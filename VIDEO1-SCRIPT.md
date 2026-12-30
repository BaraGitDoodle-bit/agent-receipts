# Progress video #1 — script & shot list

Target: ≤2 minutes, English voiceover or subtitles, screen recording,
camera optional. Show demo/code/prototype (not a montage). Record after the
first live devnet anchor if possible; if the faucet is still pending, the
honest-mock version of shot 4 below works as-is — do not fake an explorer page.

## Script (~110 seconds at normal pace)

**[0:00–0:15] Hook**
> "My AI agents claim they did the work. Checking those claims means trusting
> the agent — or redoing the work myself. So I'm building Agent Receipts:
> proof for agent work, anchored on Solana."

**[0:15–0:35] The idea**
> "The flow is simple. An agent finishes a deliverable. We hash the exact
> bytes with SHA-256 — the content itself never goes on-chain. Then the hash
> is written to Solana through the Memo program, with a timestamp and the
> agent's name. That transaction is the receipt."

**[0:35–1:05] Demo**
> "Here's day one. The CLI hashes my claim and writes a receipt file.
> Anchoring sends one devnet transaction with a self-describing memo.
> Now verification: re-hash the claim, fetch the memo from chain, compare.
> Match — verified. Change one character… and verification fails. That's
> the whole point: the evidence either matches the claim, or it doesn't."

**[1:05–1:30] Honest status / where I got stuck**
> "Honest status: hashing, receipts, and verification are working and tested
> — eight tests, including tamper detection. The first live anchor is
> blocked on something dumb: the public devnet faucet is closed, so my
> signer has zero test SOL. The receipt currently says 'offline mock' —
> labelled, not faked. Next step is funding it from the web faucet."

**[1:30–1:50] What's next**
> "Then: public repo, a registry view of an agent's receipts, agent-signed
> claims, and verdict receipts — where a second party anchors 'checked' or
> 'rejected' against a claim. Building in public for Build Station. Day one
> done."

## Shot list

1. **0:00** — Demo page (`demo/index.html`) open, title + tagline visible.
   Slow scroll or static; voiceover hook.
2. **0:15** — Terminal: `node bin/agent-receipts.js claim --text "..." --agent sherlock`
   → hash + memo printed. Zoom terminal font up before recording.
3. **0:35** — `cat receipts/day1-mvp.json` briefly (claim, memo, anchor
   fields), then `anchor` command. If live: cut to Solana Explorer devnet
   page for the transaction, memo visible. If still mock: show the
   `OFFLINE MOCK — not on-chain` output line — that's the honest shot.
4. **0:55** — `verify` with the original text → `VERIFIED ✓`. Then verify
   with one character changed → `VERIFICATION FAILED ✗`. Hold 2 seconds on
   each result.
5. **1:05** — README honest-status table on screen while narrating the
   faucet blocker.
6. **1:30** — Demo page verify card: paste claim, verify ✓, edit one
   character, verify ✗. End on the page title.

Recording notes: 1080p, terminal font ≥16px, hide unrelated windows/notifications,
no wallet balances or keys on screen (devnet signer address is fine).
Subtitles: burn in English captions (AI-assisted subtitles are allowed).

## X caption draft

> Day 1 of building Agent Receipts in public 🧾
>
> My AI agents claim they did the work — now the claim itself is verifiable.
> Hash the deliverable, anchor the hash on @solana, anyone can check the
> evidence still matches. CLI + tamper-evident verify working today; first
> live devnet anchor pending faucet test SOL (labelled mock, not faked).
>
> Building for @SuperteamVN Build Station Winter Challenge.
> #WinterChallenge #RaceUpdates

Attach the video (≤2 min). Tag @SuperteamVN and @solana. Keep the post link
+ date for the Earn submission's "Anything Else" field.
