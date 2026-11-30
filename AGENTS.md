# AI Agent Instructions

## 1. Purpose

This file defines shared instructions for all AI coding agents
working on the EBA Analyst frontend.

Shared project memory is stored in `docs/memory/` using Markdown.
It must remain portable across Claude Code, Codex, Gemini CLI
and other agents.

## 2. Before starting work

Read these files:
1. `AGENTS.md`
2. `docs/memory/PROJECT.md`
3. `docs/memory/CURRENT.md`

Read `docs/memory/DECISIONS.md` only when relevant.
Read session notes only when additional historical context is needed.

## 3. Source of truth

- Source code and tests are authoritative.
- `PROJECT.md` describes stable architecture and conventions.
- `CURRENT.md` describes verified project state and next steps.
- `DECISIONS.md` records durable technical decisions.
- Session notes provide historical context.

Verify important assumptions against actual code.
If memory conflicts with code, trust the code and correct memory.

## 4. Token efficiency and context management

Token efficiency is a project-wide priority.

### Context loading
- Never read the entire repository unless required.
- Never load all session history at startup.
- Start with relevant memory and project instructions.
- Inspect only files related to the task and dependencies.
- Avoid repeating previously established information.

### Tool usage
- Prefer targeted searches and limited command output.
- Prefer `git diff` over printing complete files.
- Avoid redundant searches and inspections.
- Never expose `.env`, credentials or tokens.
- Do not execute unrelated tests.

### Response efficiency
- Be concise and technical.
- Avoid unnecessary explanations.
- Report relevant findings and blockers.
- Ask only when missing information blocks progress.

### Memory efficiency
- Keep `CURRENT.md` under 100 lines when possible.
- Keep `PROJECT.md` under 200 lines when possible.
- Keep session reports around 10–20 lines.
- Avoid duplicating information.
- Remove obsolete information.
- Reference file paths instead of copying source code.

## 5. Code quality

- Maximum 80 characters per line.
- Prefer maximum 300 lines per source file.
- Split files when responsibilities become too large.
- Do not split files artificially.
- Avoid duplicated code.
- Prefer existing dependencies and conventions.
- Avoid unnecessary abstractions.
- Keep functions and modules focused.
- Preserve existing project architecture.

## 6. React development rules

### Components
- Extract genuinely reusable components.
- Pass data and callbacks through props.
- Prefer composition over duplicated implementations.
- Keep components focused on one responsibility.
- Avoid unnecessarily large components.
- Separate presentation from business logic.
- Reuse existing UI components before creating new ones.

### Hooks and state
- Extract reusable logic into custom hooks.
- Avoid unnecessary state and effects.
- Follow React Hooks rules.
- Keep state as close as possible to its consumers.
- Use context only when it provides a clear benefit.
- Avoid unnecessary prop drilling.

### Performance and maintainability
- Avoid premature optimization.
- Avoid unnecessary re-renders.
- Use stable keys in rendered lists.
- Avoid unnecessary dependencies.
- Preserve existing API contracts.
- Follow existing TypeScript conventions.
- Avoid `any` where TypeScript is used.

## 7. During work

- Inspect existing implementation before modifying it.
- Follow established architecture and conventions.
- Prefer small, focused changes.
- Add or update tests when appropriate.
- Do not modify unrelated files.
- Never expose secrets or `.env` contents.
- Never run destructive operations without verification.
- Do not commit or push unless explicitly requested.

## 8. End of each work session

Update shared memory automatically:

1. Update `docs/memory/CURRENT.md` with verified state
   and the next concrete step.
2. Add a concise report under `docs/memory/sessions/`.
3. Update `PROJECT.md` only when stable facts change.
4. Update `DECISIONS.md` only when a durable decision is made.
5. Run the memory validator.
6. Resolve validation errors.

Do not invent completed work or test results.
Distinguish verified facts from assumptions and pending work.

## 9. Session reports

Filename format:

`YYYY-MM-DD-short-description.md`

Include:
- Goal
- Changes
- Modified files
- Verification
- Remaining work
- Next step

## 10. Safety

Before migrations, resets, deletions, bulk updates or other
potentially destructive operations:

- Identify the target environment.
- Inspect affected resources.
- Explain the impact.
- Obtain confirmation when user data could be destroyed.

## 11. Git restrictions

Never execute Git commands that change repository state:

- `add`
- `rm`
- `mv`
- `commit`
- `tag`
- `push`
- `reset`
- `stash`
- `checkout`
- `restore`
- `switch`
- `merge`
- `rebase`
- `clean`

Read-only Git commands are permitted.

Use plain filesystem operations only when explicitly authorized.
The repository owner manages staging and commits.

## 12. Communication

Explain important changes clearly.
Prefer practical, incremental steps.

At the end of each task report:

1. Completed work
2. Modified files
3. Created files
4. Tests and actual results
5. Remaining issues
6. Next recommended step
7. Memory updates