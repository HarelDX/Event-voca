# Rules for every session on this project (always apply)

## Communicating with the user
- Every message to the user is **in Hebrew**: simple and clear, explaining what was done and why, not code.
- Technical content (code, comments, commit messages, internal identifiers) may be in English.
- Don't start building before planning + a mockup the user has approved.

## Determinism first
- All operational logic is **deterministic, in code**: routing to stations/printers, auto-fire by arrival,
  payments, check-in, permissions, sync, duplicate prevention, numbering, VAT.
  Same input → same output, with tests that cover it.
- **No AI in the operational path.** Stations (kitchen, checker, bar, hostess, cashier, waiter, cleaning)
  never wait for a model, and nothing breaks if the AI is unavailable or the network is down.

## Where AI is allowed (only if the user approves, and only like this)
- Only on the manager/office side, and only as a **suggestion that needs approval** (draft); never an automatic action.
- Runs on the server in the background (async), never blocks a screen, and is saved to a suggestions table until approved.
- Before every use, check whether a deterministic rule or simple statistics are enough – if so, no AI.
- The full policy is in docs/ai-policy.md.
