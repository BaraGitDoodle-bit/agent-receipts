#!/usr/bin/env node
'use strict';

/**
 * Agent Receipts CLI
 *
 *   agent-receipts claim  --text "..." [--agent name] [--title "..."] [--out receipt.json]
 *   agent-receipts claim  --file path  [--agent name] [--title "..."] [--out receipt.json]
 *   agent-receipts anchor --receipt receipt.json      (anchors on Solana devnet)
 *   agent-receipts verify --receipt receipt.json [--text "..." | --file path]
 *   agent-receipts status                             (devnet key + balance)
 *
 * Devnet only. No real funds, ever, in this MVP.
 */

const fs = require('node:fs');
const path = require('node:path');
const { buildClaim, buildReceipt, parseMemo, verifyLocal } = require('../src/receipt');
const sol = require('../src/solana');

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) args[key] = true;
      else { args[key] = next; i++; }
    } else args._.push(a);
  }
  return args;
}

function readReceipt(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

async function cmdClaim(args) {
  const claim = buildClaim({
    text: args.text,
    filePath: args.file,
    agent: args.agent || 'unknown-agent',
    title: args.title || '',
  });
  const receipt = buildReceipt(claim, null);
  const out = args.out || path.join('receipts', `receipt-${claim.sha256.slice(0, 12)}.json`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(receipt, null, 2) + '\n');
  console.log(`Claim hashed: sha256:${claim.sha256}`);
  console.log(`Memo:         ${receipt.memo}`);
  console.log(`Receipt:      ${out}  (not anchored yet — run: anchor --receipt ${out})`);
}

async function cmdAnchor(args) {
  if (!args.receipt) throw new Error('anchor needs --receipt <file>');
  const receipt = readReceipt(args.receipt);
  if (receipt.anchor && receipt.anchor.network !== 'offline-mock') {
    console.log(`Already anchored: ${receipt.anchor.explorerUrl}`);
    return;
  }
  if (args.offline) {
    // Clearly-labelled local mock: proves the receipt flow without claiming
    // anything is on-chain. Replaced by a real anchor once devnet SOL lands.
    receipt.anchor = {
      network: 'offline-mock',
      program: 'memo (simulated)',
      signature: null,
      slot: null,
      blockTime: null,
      signer: sol.loadOrCreateKeypair().publicKey.toBase58(),
      explorerUrl: null,
      note: 'OFFLINE MOCK — not on-chain. Fund the devnet signer at https://faucet.solana.com and run anchor without --offline for a real devnet receipt.',
    };
    fs.writeFileSync(args.receipt, JSON.stringify(receipt, null, 2) + '\n');
    console.log('Offline mock anchor recorded (NOT on-chain).');
    console.log(receipt.anchor.note);
    return;
  }
  const connection = sol.getConnection();
  const keypair = sol.loadOrCreateKeypair();
  console.log(`Devnet signer: ${keypair.publicKey.toBase58()}`);
  const balance = await sol.ensureDevnetFunds(connection, keypair);
  console.log(`Devnet balance: ${(balance / 1e9).toFixed(4)} SOL (test funds)`);
  console.log(`Anchoring memo: ${receipt.memo}`);
  receipt.anchor = await sol.anchorMemo(connection, keypair, receipt.memo);
  fs.writeFileSync(args.receipt, JSON.stringify(receipt, null, 2) + '\n');
  console.log(`Anchored ✓  slot ${receipt.anchor.slot}`);
  console.log(`Explorer:   ${receipt.anchor.explorerUrl}`);
}

async function cmdVerify(args) {
  if (!args.receipt) throw new Error('verify needs --receipt <file>');
  const receipt = readReceipt(args.receipt);
  const local = verifyLocal(receipt, { text: args.text, filePath: args.file });
  for (const c of local.checks) console.log(`${c.ok ? '✓' : '✗'} ${c.name} — ${c.detail}`);
  let ok = local.ok;
  if (receipt.anchor && receipt.anchor.network === 'offline-mock') {
    console.log('… anchor is an OFFLINE MOCK (not on-chain); local checks only');
  } else if (receipt.anchor) {
    const connection = sol.getConnection();
    const onChainMemo = await sol.fetchMemo(connection, receipt.anchor.signature);
    const parsed = parseMemo(onChainMemo);
    const match = !!parsed && parsed.sha256 === receipt.claim.sha256;
    console.log(`${match ? '✓' : '✗'} on-chain memo matches claim — ${onChainMemo || '(no memo found)'}`);
    console.log(`  tx: ${receipt.anchor.explorerUrl}`);
    ok = ok && match;
  } else {
    console.log('… receipt is not anchored yet (local checks only)');
  }
  console.log(ok ? 'VERIFIED ✓' : 'VERIFICATION FAILED ✗');
  process.exitCode = ok ? 0 : 1;
}

async function cmdStatus() {
  const connection = sol.getConnection();
  const keypair = sol.loadOrCreateKeypair();
  const balance = await connection.getBalance(keypair.publicKey);
  console.log(`Network:        solana-devnet (${sol.DEFAULT_RPC})`);
  console.log(`Devnet signer:  ${keypair.publicKey.toBase58()}`);
  console.log(`Balance:        ${(balance / 1e9).toFixed(4)} SOL (test funds)`);
  console.log(`Keypair file:   ${sol.KEY_PATH} (local only, gitignored)`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  if (cmd === 'claim') return cmdClaim(args);
  if (cmd === 'anchor') return cmdAnchor(args);
  if (cmd === 'verify') return cmdVerify(args);
  if (cmd === 'status') return cmdStatus();
  console.log('Usage: agent-receipts <claim|anchor|verify|status> [options]  (see header of bin/agent-receipts.js)');
  process.exitCode = cmd ? 1 : 0;
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exitCode = 1;
});
