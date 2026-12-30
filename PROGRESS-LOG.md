# Agent Receipts — progress log

Built in public for the Superteam Build Station Winter Challenge.
One entry per progress update; each entry maps to a ≤2-minute video.

## Entry #1 — 29 Dec 2026: idea → working CLI in one day

**Inspiration.** I run AI agents that do real work for me — research, builds,
grant applications. The recurring problem: an agent *claims* something is
done, and checking the claim means trusting the agent or redoing the work.
Agent Receipts is the fix I'm building: every work claim gets hashed and
anchored on Solana, so the claim itself becomes verifiable evidence.

**What got built today.**

- Registered for Build Station (solo, outside Vietnam, idea stage).
- CLI in Node.js with four commands: `claim` (SHA-256 hash of text/file →
  receipt JSON), `anchor` (write the hash to Solana devnet via the Memo
  program), `verify` (re-hash content + fetch on-chain memo, tamper-evident),
  `status`.
- Memo format: `agent-receipts/v1 sha256:<hash> ts:<time> agent:<id>` —
  self-describing, readable in any explorer.
- 8 unit tests passing, including tamper detection (change one character →
  verification fails).
- Single-file browser demo: hash and verify in-page.
- Safety rails: devnet-only (code refuses mainnet RPC), local throwaway
  keypair, claim content never goes on-chain — only its hash.

**Where I got stuck.** The first live devnet anchor. The public devnet RPC
faucet is closed (`410 Gone: The RPC faucet is closed on this cluster`), so
the automated airdrop path is dead and the signer sits at 0 test SOL. The
anchor code is complete; it needs free test SOL from faucet.solana.com.
Until then the day-1 receipt carries a clearly-labelled `offline-mock`
anchor — I would rather show an honest "pending" than fake an on-chain link.

**What helped / lesson.** Designing the receipt format before the chain code.
Because the memo is self-describing and the receipt JSON is self-contained,
the mock/real anchor swap is one command, and verification logic didn't care
which mode produced the receipt. Lesson: in build-in-public, the honest
status table is a feature, not an embarrassment — judges and users can see
exactly what is live and what is not.

**Next.** Fund the devnet signer → first real anchor + explorer link →
public repo → progress video #1 → submit the Earn entry early and keep
updating it.

## Entry #2 — 30 Dec 2026: video #1 recorded, repo copy ready, anchor still pending

**What got built today.**

- Checked the devnet signer balance read-only via RPC: still **0 test SOL**
  (slot 538650097). No anchor was faked; the day-1 receipt still carries the
  labelled `offline-mock` anchor.
- Recorded progress video #1 (114 seconds, 1920×1080, English captions
  burned in) from real CLI output captured today: claim → SHA-256 hash →
  receipt → `VERIFIED ✓`, then one character changed →
  `VERIFICATION FAILED ✗`, with the honest offline-mock anchor status on
  screen. Caption draft with @SuperteamVN @solana #WinterChallenge
  #RaceUpdates saved beside the video.
- Prepared a clean public-repo copy (code, demo, README, LICENSE,
  PROGRESS-LOG, VIDEO1-SCRIPT, receipts, evidence) with `.keys/` excluded
  and `.gitignore` covering keys; tests pass from the copy.

**Where I got stuck.** Same faucet wall: the RPC faucet is closed and
faucet.solana.com refuses AI agents, so the first live anchor needs a human
tap. Everything else — hashing, receipts, verification, video, repo — moved
without it.

**Lesson.** A blocked step does not have to block the build. Recording the
honest-mock version of the video today keeps the build-in-public cadence
real; the live-anchor cut becomes video #2's opening shot instead of a
reason to wait.

**Next.** Human faucet tap → first real devnet anchor + explorer link →
public repo → post video #1 on X → submit the Earn entry early (1 credit)
and keep updating it; join the builder Telegram and a Luma session for the
participation bonus.
