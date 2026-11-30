# Claude Code Instructions

## Before starting

1. Read `AGENTS.md`.
2. Read `docs/memory/CURRENT.md`.
3. Read only relevant sections of `docs/memory/PROJECT.md`.
4. Consult `docs/memory/DECISIONS.md` only when relevant.

Follow all shared rules in `AGENTS.md`.

## Token efficiency

- Do not load the full repository or session history.
- Inspect only files relevant to the task.
- Use targeted searches and limited command output.
- Reuse verified findings from the current conversation.
- Avoid repeating explanations and investigations.
- Prefer diffs over complete file output.
- Keep responses concise.

## React development

- Reuse existing components and hooks.
- Extract genuinely reusable components.
- Pass data and callbacks through props.
- Avoid duplicated logic and unnecessary abstractions.
- Keep components focused and maintainable.
- Preserve existing architecture and API contracts.

## Code limits

- Maximum 80 characters per line.
- Prefer maximum 300 lines per source file.
- Split files when responsibilities become too large.
- Avoid artificial fragmentation.

## Verification

- Review the final diff.
- Run relevant tests and checks.
- Never report unexecuted tests as successful.
- Resolve relevant errors before completion.

## Memory

At the end of each task, update shared memory
as specified in `AGENTS.md`.

Run the memory validator after updating memory.

## Git restrictions

Never run any Git command that changes repository state:

`add`, `rm`, `mv`, `commit`, `tag`, `push`, `reset`,
`stash`, `checkout`, `restore`, `switch`, `merge`,
`rebase`, `clean`.

Read-only Git commands are permitted.

Delete or move files with plain `rm`/`mv` only when
explicitly authorized. The owner stages and commits.