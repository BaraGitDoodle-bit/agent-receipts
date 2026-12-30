'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');

const MEMO_PREFIX = 'agent-receipts/v1';

/** SHA-256 hex digest of a Buffer or string. */
function sha256Hex(data) {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(String(data), 'utf8');
  return crypto.createHash('sha256').update(buf).digest('hex');
}

/**
 * Build a claim record from text or a file.
 * The claim content itself never goes on-chain; only its hash does.
 */
function buildClaim({ text, filePath, agent = 'unknown-agent', title = '' } = {}) {
  if (!text && !filePath) throw new Error('buildClaim needs either text or filePath');
  let bytes;
  let source;
  if (filePath) {
    bytes = fs.readFileSync(filePath);
    source = { kind: 'file', name: require('node:path').basename(filePath), sizeBytes: bytes.length };
  } else {
    bytes = Buffer.from(String(text), 'utf8');
    source = { kind: 'text', preview: String(text).slice(0, 120) };
  }
  return {
    version: 1,
    agent,
    title,
    source,
    sha256: sha256Hex(bytes),
    createdAt: new Date().toISOString(),
  };
}

/**
 * The memo string anchored on Solana. Compact and self-describing so anyone
 * who finds the transaction can tell what it is and re-verify the hash.
 * Format: agent-receipts/v1 sha256:<64 hex> ts:<ISO-8601> agent:<id>
 */
function buildMemo(claim) {
  const agent = String(claim.agent || 'unknown-agent').replace(/\s+/g, '-').slice(0, 48);
  return `${MEMO_PREFIX} sha256:${claim.sha256} ts:${claim.createdAt} agent:${agent}`;
}

/** Parse a memo string back into its fields, or return null if it is not ours. */
function parseMemo(memo) {
  if (typeof memo !== 'string') return null;
  const m = memo.match(/^agent-receipts\/v1 sha256:([0-9a-f]{64}) ts:(\S+) agent:(\S+)$/);
  if (!m) return null;
  return { sha256: m[1], createdAt: m[2], agent: m[3] };
}

/**
 * Assemble the receipt JSON that gets saved/shared after anchoring.
 * `anchor` is null for a local-only (not yet anchored) receipt.
 */
function buildReceipt(claim, anchor = null) {
  return {
    type: 'agent-receipt',
    version: 1,
    claim,
    memo: buildMemo(claim),
    anchor,
  };
}

/**
 * Local verification: does this content still hash to the value in the receipt,
 * and does the receipt's memo agree with the claim?
 * Returns { ok, checks: [{name, ok, detail}] }.
 */
function verifyLocal(receipt, { text, filePath } = {}) {
  const checks = [];
  const parsed = parseMemo(receipt.memo);
  checks.push({
    name: 'memo format',
    ok: !!parsed,
    detail: parsed ? 'memo parses as agent-receipts/v1' : 'memo does not parse',
  });
  if (parsed) {
    checks.push({
      name: 'memo hash matches claim hash',
      ok: parsed.sha256 === receipt.claim.sha256,
      detail: `memo ${parsed.sha256.slice(0, 12)}… vs claim ${receipt.claim.sha256.slice(0, 12)}…`,
    });
  }
  if (text !== undefined || filePath) {
    const bytes = filePath ? fs.readFileSync(filePath) : Buffer.from(String(text), 'utf8');
    const actual = sha256Hex(bytes);
    checks.push({
      name: 'content hash matches claim',
      ok: actual === receipt.claim.sha256,
      detail: actual === receipt.claim.sha256
        ? 'content is byte-identical to what was claimed'
        : `content hashes to ${actual.slice(0, 12)}…, claim says ${receipt.claim.sha256.slice(0, 12)}…`,
    });
  }
  return { ok: checks.every((c) => c.ok), checks };
}

module.exports = { MEMO_PREFIX, sha256Hex, buildClaim, buildMemo, parseMemo, buildReceipt, verifyLocal };
