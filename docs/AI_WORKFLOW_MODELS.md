# Who implements and reviews

The chat where you start work controls the model and reasoning effort. Use native
Codex delegation with both settings omitted so new agents inherit the parent
turn's selection. Leave them unset in project roles and agent defaults too.
A separate chat or standalone scheduled task starts with its own selection.
Personal defaults and platform controls still apply.

## One implementation owner

- For direct work the primary chat implements, tests and corrects the change.
  A separate worker is optional. If delegating, hand ownership to one
  `pw_worker` and stop editing. Resume the existing owner on continuation.
- Use `pw_designer` for substantive design under `AI_ISSUE_WORKFLOW.md`.
  The designer works read-only. The authorized publisher makes durable issue writes.
- For every final review, explicitly start a fresh independent `pw_reviewer`
  with a bounded handoff and no inherited conversation history. Use the same
  role for every risk level. For HIGH, trace authorization, state integrity,
  compatibility, concurrent or repeated requests, external effects and recovery
  wherever applicable. Reuse that reviewer for corrections under section 5.
- Patch (`pw_coordinator`) is optional for direct development. For delegated
  work follow `AI_WORKFLOW_COORDINATOR.md`. Only an active verified grant can
  give Patch release authority. Labels never authorize work or release.

## Handoff

Use the project role under `.codex/agents/`. If the client only supports generic
native agents, pass the complete role instructions to a fresh agent with
`fork_turns` set to `none` and preserve all applicable controls. Include the
repository root, task and authority, contract, risk, relevant source, evidence,
base and head, expected output and stop conditions. Record who did the work,
the reviewer run, inspected commits and result.

Designers and reviewers must never edit files or perform external writes.
The parent session controls actual permissions. A role's read-only instruction
or sandbox declaration alone cannot enforce a separate sandbox. Respect stricter
local requirements, including a read-only coordinator. If a required role,
independent context or required control is unavailable, report the specific
blocker at that step. Never substitute self-review.
