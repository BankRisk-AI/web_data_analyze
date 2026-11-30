# Gemini Instructions

## Before starting

1. Read `AGENTS.md`.
2. Read `docs/memory/CURRENT.md`.
3. Consult only relevant sections of `docs/memory/PROJECT.md`.
4. Consult `docs/memory/DECISIONS.md` when relevant.
5. Review relevant session reports only when historical context is needed.

Follow all shared rules defined in `AGENTS.md`.

## Token efficiency

- Do not load the entire repository or session history.
- Inspect only files relevant to the current task.
- Use targeted searches and limited command output.
- Prefer diffs over reading entire files.
- Reuse verified findings from the current conversation.
- Avoid repeating explanations and investigations.
- Keep responses concise.

## React development

- Follow the existing project architecture.
- Reuse components and hooks where appropriate.
- Extract genuinely reusable components and logic.
- Pass data and callbacks through props.
- Avoid duplicated logic and unnecessary abstractions.
- Preserve existing functionality and API contracts.

## Code quality

- Maximum 80 characters per line.
- Prefer a maximum of 300 lines per source file.
- Split files when their responsibilities become too large.
- Avoid artificial fragmentation.
- Review changes and run relevant tests.

## Memory management

At the end of each task:

1. Update `docs/memory/CURRENT.md`.
2. Create a concise session report in
   `docs/memory/sessions/`.
3. Update `PROJECT.md` only for stable architectural changes.
4. Update `DECISIONS.md` for significant technical decisions.
5. Run the memory validator and resolve any errors.

## Git and safety

- Never execute state-changing Git commands.
- Read-only Git commands are allowed.
- Do not commit, push, merge, rebase, reset, stash or switch branches.
- Do not delete or move files without explicit authorization.
- Do not overwrite existing files.
- Avoid destructive operations and exposure of secrets.
- Preserve the existing implementation unless changes are explicitly requested.

## Final report

After each task, report:

- Completed work.
- Modified or created files.
- Tests and verification results.
- Remaining issues.
- Recommended next step.
- Memory files updated.