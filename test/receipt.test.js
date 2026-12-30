'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { sha256Hex, buildClaim, buildMemo, parseMemo, buildReceipt, verifyLocal } = require('../src/receipt');

test('sha256Hex matches the known SHA-256 of "abc"', () => {
  assert.equal(
    sha256Hex('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
});

test('text claim hashes content and carries metadata', () => {
  const claim = buildClaim({ text: 'delivered report v1', agent: 'sherlock', title: 'Report' });
  assert.equal(claim.sha256, sha256Hex('delivered report v1'));
  assert.equal(claim.agent, 'sherlock');
  assert.equal(claim.source.kind, 'text');
});

test('file claim hashes file bytes', () => {
  const tmp = path.join(os.tmpdir(), `agent-receipts-test-${process.pid}.txt`);
  fs.writeFileSync(tmp, 'file body');
  try {
    const claim = buildClaim({ filePath: tmp, agent: 'kaito' });
    assert.equal(claim.sha256, sha256Hex('file body'));
    assert.equal(claim.source.kind, 'file');
    assert.equal(claim.source.sizeBytes, 9);
  } finally {
    fs.unlinkSync(tmp);
  }
});

test('memo round-trips through parseMemo', () => {
  const claim = buildClaim({ text: 'hello', agent: 'my agent' });
  const memo = buildMemo(claim);
  const parsed = parseMemo(memo);
  assert.equal(parsed.sha256, claim.sha256);
  assert.equal(parsed.agent, 'my-agent');
  assert.equal(parsed.createdAt, claim.createdAt);
});

test('parseMemo rejects foreign memos', () => {
  assert.equal(parseMemo('just a random memo'), null);
  assert.equal(parseMemo('agent-receipts/v1 sha256:xyz'), null);
  assert.equal(parseMemo(null), null);
});

test('verifyLocal passes for untouched content', () => {
  const claim = buildClaim({ text: 'original claim', agent: 'sherlock' });
  const receipt = buildReceipt(claim, null);
  const result = verifyLocal(receipt, { text: 'original claim' });
  assert.equal(result.ok, true);
});

test('verifyLocal fails when content was tampered with', () => {
  const claim = buildClaim({ text: 'original claim', agent: 'sherlock' });
  const receipt = buildReceipt(claim, null);
  const result = verifyLocal(receipt, { text: 'edited claim' });
  assert.equal(result.ok, false);
  assert.equal(result.checks.find((c) => c.name === 'content hash matches claim').ok, false);
});

test('verifyLocal fails when memo hash was swapped', () => {
  const claim = buildClaim({ text: 'original claim', agent: 'sherlock' });
  const receipt = buildReceipt(claim, null);
  receipt.memo = receipt.memo.replace(claim.sha256, sha256Hex('something else'));
  const result = verifyLocal(receipt, {});
  assert.equal(result.ok, false);
});
