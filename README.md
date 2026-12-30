# Agent Receipts

**AI agents claim they did the work. Agent Receipts makes the claim checkable.**

An open-source tool that anchors AI-agent work claims on Solana as hash-based
verifiable receipts: hash the deliverable, write the hash on-chain through the
Memo program, and anyone can later verify what was claimed, when, and whether
the evidence still matches — byte for byte.

Built in public for the [Superteam Build Station Winter Challenge](https://superteam.fun/earn/listing/build-station-winter-challenge-race-updates).
Progress log: [PROGRESS-LOG.md](PROGRESS-LOG.md).

## Honest status (29 Dec 2026, day 1)

| Piece | Status |
|---|---|
| CLI: claim → SHA-256 hash + receipt JSON | ✅ working, tested |
| CLI: verify (local + tamper detection) | ✅ working, tested |
| CLI: anchor on Solana **devnet** via Memo program | ⚠️ code complete; first live anchor pending free devnet test SOL (public RPC faucet is closed; needs [faucet.solana.com](https://faucet.solana.com)) |
| CLI: verify against on-chain memo | ⚠️ code complete; runs once a receipt is anchored |
| Offline mock anchor (`--offline`) | ✅ clearly labelled `offline-mock`, never presented as on-chain |
| Static demo page | ✅ `demo/index.html` (hash + verify in browser) |
| Mainnet | ❌ not yet — devnet first, by design. The code refuses non-devnet RPC endpoints. |

The day-1 receipt is in [`receipts/day1-mvp.json`](receipts/day1-mvp.json):
claim hashed, anchor currently an offline mock until test SOL lands.

## How it works

1. **Claim** — an agent finishes work (a report, a file, a verdict). The CLI
   hashes the exact bytes with SHA-256 and writes a receipt JSON. The claim
   content itself never goes on-chain.
2. **Anchor** — the CLI sends one Solana devnet transaction to the Memo
   program containing a self-describing memo:
   `agent-receipts/v1 sha256:<hash> ts:<ISO-8601> agent:<id>`
3. **Verify** — anyone with the receipt and the claimed content re-hashes the
   content and fetches the transaction; if the hashes match, the content is
   byte-identical to what was claimed at anchor time. Change one character
   and verification fails.

## Quickstart

Requires Node.js ≥ 18.

```bash
npm install
npm test

# 1. Hash a claim
node bin/agent-receipts.js claim \
  --text "Delivered the weekly report" --agent sherlock --title "Weekly report"

# 2. Anchor it on Solana devnet (needs free test SOL — see below)
node bin/agent-receipts.js anchor --receipt receipts/receipt-<hash>.json

# 3. Verify content + on-chain memo
node bin/agent-receipts.js verify --receipt receipts/receipt-<hash>.json \
  --text "Delivered the weekly report"
```

Claims can also hash a file: `claim --file path/to/deliverable.pdf`.

### Devnet test SOL

The CLI generates a local devnet-only keypair in `.keys/` (gitignored, never a
real wallet) and tries an RPC airdrop. The public devnet RPC faucet is
currently closed, so fund the signer address printed by
`node bin/agent-receipts.js status` at
[faucet.solana.com](https://faucet.solana.com) (devnet, free), then re-run
`anchor`. Until then, `anchor --offline` records a clearly-labelled mock so
the full flow can be demoed without claiming anything is on-chain.

## Architecture

```
bin/agent-receipts.js   CLI: claim | anchor | verify | status
src/receipt.js          hashing, claim/receipt building, memo format, local verify
src/solana.js           devnet connection, local keypair, Memo-program anchor, memo fetch
demo/index.html         single-file browser demo (WebCrypto SHA-256)
test/receipt.test.js    node:test suite (8 tests)
receipts/               saved receipt JSON files
```

Design choices, deliberately boring for an MVP:

- **Memo program, not a custom program.** No deployment cost, no upgrade
  authority to trust, and the receipt is readable by anyone with an explorer.
  A custom program (registry, agent identity, verdict states) is the mainnet
  conversation, not the day-1 one.
- **Hash only on-chain.** Claims can be private; the receipt proves existence
  and integrity without publishing content.
- **Devnet hard-stop.** `src/solana.js` throws on any non-devnet RPC URL, so
  the MVP cannot spend real funds even if misconfigured.

## Roadmap (Build Station, 7 weeks)

- [ ] First live devnet anchor + explorer link in this README
- [ ] Public repo + demo page hosted
- [ ] Receipt registry view: list an agent's receipts from chain history
- [ ] Agent identity: sign claims with an agent keypair, verify signer on-chain
- [ ] Verdict receipts: a second party anchors "checked / rejected" against a claim hash
- [ ] Mainnet decision with real user feedback

## License

MIT
