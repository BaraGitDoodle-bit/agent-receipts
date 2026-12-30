'use strict';

/**
 * Solana devnet anchoring via the Memo program.
 *
 * Devnet only, by design: this module refuses any endpoint that is not a
 * devnet URL, so the MVP can never accidentally spend real funds.
 */

const fs = require('node:fs');
const path = require('node:path');
const {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
  LAMPORTS_PER_SOL,
} = require('@solana/web3.js');

const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
const DEFAULT_RPC = 'https://api.devnet.solana.com';
const KEY_DIR = path.join(__dirname, '..', '.keys');
const KEY_PATH = path.join(KEY_DIR, 'devnet-keypair.json');

function getConnection(rpcUrl = process.env.AGENT_RECEIPTS_RPC || DEFAULT_RPC) {
  if (!/devnet/i.test(rpcUrl)) {
    throw new Error(`Refusing non-devnet RPC endpoint: ${rpcUrl}. Agent Receipts MVP is devnet-only.`);
  }
  return new Connection(rpcUrl, 'confirmed');
}

/** Load the local devnet keypair, creating one on first use. Never a real wallet. */
function loadOrCreateKeypair() {
  if (fs.existsSync(KEY_PATH)) {
    const secret = Uint8Array.from(JSON.parse(fs.readFileSync(KEY_PATH, 'utf8')));
    return Keypair.fromSecretKey(secret);
  }
  fs.mkdirSync(KEY_DIR, { recursive: true });
  const kp = Keypair.generate();
  fs.writeFileSync(KEY_PATH, JSON.stringify(Array.from(kp.secretKey)), { mode: 0o600 });
  return kp;
}

async function ensureDevnetFunds(connection, keypair, minSol = 0.05) {
  let balance = await connection.getBalance(keypair.publicKey);
  if (balance >= minSol * LAMPORTS_PER_SOL) return balance;
  let sig;
  try {
    sig = await connection.requestAirdrop(keypair.publicKey, LAMPORTS_PER_SOL);
  } catch (err) {
    throw new Error(
      `Devnet signer ${keypair.publicKey.toBase58()} has ${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL ` +
      `and the RPC faucet refused an airdrop (${err.message}). ` +
      `Fund it with free test SOL at https://faucet.solana.com (devnet, paste the address above), then re-run anchor.`
    );
  }
  const latest = await connection.getLatestBlockhash();
  await connection.confirmTransaction({ signature: sig, ...latest }, 'confirmed');
  balance = await connection.getBalance(keypair.publicKey);
  return balance;
}

/** Anchor a memo string on devnet. Returns anchor metadata for the receipt. */
async function anchorMemo(connection, keypair, memo) {
  const ix = new TransactionInstruction({
    keys: [{ pubkey: keypair.publicKey, isSigner: true, isWritable: false }],
    programId: MEMO_PROGRAM_ID,
    data: Buffer.from(memo, 'utf8'),
  });
  const tx = new Transaction().add(ix);
  const signature = await sendAndConfirmTransaction(connection, tx, [keypair], {
    commitment: 'confirmed',
  });
  const info = await connection.getTransaction(signature, {
    commitment: 'confirmed',
    maxSupportedTransactionVersion: 0,
  });
  return {
    network: 'solana-devnet',
    program: 'memo',
    signature,
    slot: info ? info.slot : null,
    blockTime: info && info.blockTime ? new Date(info.blockTime * 1000).toISOString() : null,
    signer: keypair.publicKey.toBase58(),
    explorerUrl: `https://explorer.solana.com/tx/${signature}?cluster=devnet`,
  };
}

/** Fetch a transaction and extract our memo string, or null if absent. */
async function fetchMemo(connection, signature) {
  const tx = await connection.getTransaction(signature, {
    commitment: 'confirmed',
    maxSupportedTransactionVersion: 0,
  });
  if (!tx) return null;
  const message = tx.transaction.message;
  const accountKeys = message.staticAccountKeys || message.accountKeys;
  for (const ix of message.compiledInstructions || message.instructions) {
    const programId = accountKeys[ix.programIdIndex];
    if (programId && programId.equals(MEMO_PROGRAM_ID)) {
      const data = Buffer.from(ix.data, 'base64');
      return data.toString('utf8');
    }
  }
  return null;
}

module.exports = {
  MEMO_PROGRAM_ID,
  DEFAULT_RPC,
  KEY_PATH,
  getConnection,
  loadOrCreateKeypair,
  ensureDevnetFunds,
  anchorMemo,
  fetchMemo,
};
