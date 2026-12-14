# Portable issue workflow v4.0

This is the procedural authority for issue work. The issue is the canonical intent,
decision and evidence record; the PR links to it. Do not copy the full record into
chat, a second spec or a recurring prompt. Repository facts belong in the profile
and existing architecture documents. Role dispatch is in `AI_WORKFLOW_MODELS.md`;
release mechanics are in `AI_WORKFLOW_RELEASE.md`. Load only the relevant sections.

## 1. Packet — intent before implementation

Advice, questions, explanation and read-only diagnosis authorize inspection and reporting
only. A question during authorized work does not amend the scope or abandon that work;
answer it and continue the established contract unless the owner explicitly changes it.
Drafting a packet does not file it or authorize Work. Requested filing of an already-written
ticket needs no handoff. An authorized publisher performs the durable issue write.
When Patch is asked for substantive discovery or to shape a ticket, use the existing
read-only `pw_designer`; Patch or another authorized publisher records its result. Simple
questions need no handoff. A separate chat for discovery is optional.

Use `templates/AI_ISSUE_TEMPLATE.md` through **Scope contract** only. Preserve the
original request as an accurate excerpt with a durable source reference, or quote
it directly when no durable link exists. Preserve qualifications and settled
choices; redact secrets without changing meaning. Identify the user's explicit
requirements separately from necessary technical implications, harmless assumptions
and optional suggestions. Optional ideas are not acceptance criteria.

Write a compact outcome, testable numbered ACs, non-goals, existing behavior to
preserve and known safety boundaries. Do not invent a page, role, provider, data
model or technical requirement to fill the packet. Packet creation needs only
light context, not repository-wide discovery. Ask only if missing information
materially changes the requested outcome. Creating a packet does not authorize
implementation; creating a GitHub issue is authorized when the user requests it.
If the tracker is unavailable, deliver the draft and say it was not posted.

## 2. Work authorization and bounded design

“Work issue X” authorizes the feature-branch/draft-PR path through release readiness,
including updating the issue/PR, in-scope corrections and non-destructive tests in
safe local/preview resources. Preserve unrelated work. Confirm ordinary PR/preview
CI does not itself deploy to production or perform unauthorized provider writes
before pushing. Apply section 4 admission checks before publication or any CI trigger.
Use approved repository mechanisms; do not change CI to evade a gate.

The primary chat normally owns implementation, tests and corrections. Throughout
this workflow, “worker” means that single owner. If Patch coordinates the issue,
it hands implementation to one worker and arranges any required design and review
that the worker cannot start directly. The coordinating chat stays out of edits.

Read the original request, issue plus material comments, applicable instruction
chain, working state and relevant profile/map entries. Establish one implementation
owner and follow the role boundaries in `AI_WORKFLOW_MODELS.md`. Before creating a
branch or draft, inspect overlapping issues/PRs, working trees and prior branches,
including unpublished commits and dirty work. Keep one active issue/release scope per
target, one owner, one branch and one draft. Reuse the established lane; supersede it
only after unique work is accounted for, preserved or deliberately dispositioned under
owner authority. An idle or blocked lane is not abandoned. Start the next issue only
after verified release or defined non-release completion, or explicit owner
reprioritization when blocked, recording how existing work is retained.

Keep one compact current-state entry in the existing issue record, distinguishing local
branch/dirty state/head, published PR/head, exact CI run/result/tested SHA, independently
reviewed base/head, approval/merge identity, and deployed identity/postchecks. Do not
infer a later state from an earlier one or create another status system.

An uninitialized profile is a navigation gap: discover the facts needed for this issue read-only and
record them, rather than force a whole-repository mapping exercise. Unknown release
facts block release, not independent safe work. Missing facts that affect safe
implementation block that part of work.

Compare original intent, packet and proposed behavior before editing. Correct
clerical packet errors with a short explanation. If a material mismatch exists,
do not implement the conflicting part; present the mismatch and recommended
resolution together. Faithful capture plus Work authorization needs no new approval.
For each proposed required input or approval, ask what the person would supply,
what decision it changes, and whether existing evidence already answers it.

Use the profile/map as an index; inspect current source, relevant callers/consumers,
permissions, storage, jobs and provider effects far enough to find plausible
regressions. Expand only on evidence of coupling. Reuse source-grounded facts until
relevant changes invalidate them. Update only affected architecture/map sections.

Record one **Execution record** below the contract. It adds a repository-grounded
approach, affected paths/invariants, risk, selected roles and AC/failure-mode evidence
plan; it does not repeat or redefine the product specification. For nontrivial or
HIGH work, request one bounded pass from the configured designer. Give the designer the
contract, verified source, relevant invariants and risks, and only the material
questions. The designer returns
the selected approach, architecture fit, necessary storage/API/UI changes, affected
paths, invariants and failure modes, validation needs and unresolved material questions.
A prior direct design decision can satisfy this substantive design gate when its verified
contract, source, invariants, risks and selected approach still match the current issue;
record its source and why it applies rather than requesting another pass. Discovery or
ticket drafting alone does not satisfy mandatory design. Reuse a qualifying decision from a
separate chat. Tests, Git/status loops and release bookkeeping
remain with the roles that own them. A trivial change
following a verified, already-approved pattern only needs the worker's concise
path/test note. Do not add a routine second plan reviewer to a solution chosen by the configured designer.

Default to reuse of existing pages, routes, components, services, data models and
permissions. Do not create a page for a process change when an existing page can
reasonably support it. Avoid speculative abstractions, dependencies, roles, tables,
infrastructure, renamed concepts and unrelated cleanup. Smallest coherent means
fixing the actual problem across affected paths, not a brittle line-count shortcut.

The designer may select a bounded internal redesign within the approved outcome: record
why reuse/smaller change fails, the alternative, compatibility and verification.
Before coding a new page, major UI, table, service, provider, role, dependency,
background process or configuration system, perform a scope-shape check: is it needed
for the authorized outcome or safety, why is existing architecture insufficient, and
what is the smallest coherent addition? Necessary bounded technology can proceed
under technical design authority; optional technology does not ship.
Expanded product behavior, a new external service or operating cost, a consequential
new data/permission boundary or changed non-goal requires owner authority before
implementation. A covered release operation, including an enumerated migration or
necessary destructive step, follows the separate authority in `AI_WORKFLOW_RELEASE.md`;
technical necessity or Work authority alone grants no production authority.

Freeze the behavior and chosen approach in the execution record, noting the Work
authorization and design decision. Workers can make ordinary implementation choices
inside it. A material amendment records changed boundary, evidence/reason, authority
(user message or the designer's in-scope engineering decision), affected AC/design/evidence,
and continuation point. Only meaningful amendments need recording. Review preferences
and agent ideas do not become approved requirements.

## 3. Risk and implementation

| Lane | Trigger | Design / final review | Evidence depth |
|---|---|---|---|
| ROUTINE | Copy, docs, bounded styling, pure isolated logic without sensitive effects | Existing pattern can skip design; independent `pw_reviewer` | Relevant checks; UI preview when behavior/layout changes |
| STANDARD | Ordinary UI/API/state using established patterns | Configured designer unless genuinely trivial pattern; independent `pw_reviewer` | Focused tests, affected integration and configured CI |
| HIGH | Auth/permissions/privacy/security, money, existing-data/schema mutation, provider effects, concurrency/idempotency, mutating jobs, destructive or sensitive shared foundations | Configured designer and fresh independent `pw_reviewer` with HIGH scrutiny | Failure/negative paths, compatibility/recovery, affected suites and required CI |

Apply repository-specific additional risks. Small diffs can be HIGH; do not downgrade
to save cost. Trace only applicable risks. For auth, test unauthorized actors and
cross-boundary access; for money, relevant precision, replay and persistent invariants;
for migrations, historical state, deterministic pre/postconditions and failure bounds.
Do not expand product scope because the risk is higher.

Implement the frozen approach with one owner. The worker owns ordinary implementation detail
after design freeze. If a material design assumption actually fails, pause affected
work and send the designer one focused escalation: evidence, violated assumption, smallest
alternatives and recommended resolution. Do not request a fresh whole design or restart
whole-repository discovery. Record unrelated improvements in one brief deferred note;
do not automatically create issues. Return consolidated findings through the primary,
not through the user as a relay.

## 4. Validation and evidence reuse

Map each AC and important failure mode to evidence. Use the repository's existing
commands and test infrastructure, confirmed from tracked configuration. During edits,
run focused tests and affected integration. Freeze the base/head, then run the actual
full suite and build once through required CI, subject to repository gates; do not
routinely duplicate them locally. Use required CI as the normal broad-suite authority.
A repository-required local check or a concrete CI gap still applies. Do not weaken
meaningful assertions, suppress failures, bypass required checks, or add a new test stack
merely for the issue.

Before any push, draft creation/synchronization (including a correction to an already-open
draft), dispatch or retry that could launch CI, inspect actual trigger/admission semantics,
tracked workflow/configuration, trust, side effects, required checks and existing runs.
Publication itself may admit restricted CI. Complete review first when the repository
requires it for self-hosted admission: if publication triggers that admission, independently
inspect the frozen local base/head diff before publication. Immediately before each covered
triggering action, verify any separately required runner/credential permission is current,
exact and unconsumed; then publish exactly the inspected candidate and collect terminal
checks. If automatic registration/admission would precede a required grant being bound,
or prerequisites otherwise cannot be safely ordered, stop that action; do not weaken controls.
For manual-dispatch self-hosted flows that safely queue without runner admission, bind
required authorization to the queued run before credential creation/runner admission.
Request permission at its covered action, not unnecessarily earlier.
Deduplicate against a matching run for the same candidate/configuration and required
checks; a historical run is never promoted to a new tested SHA. Review and safe hosted
checks may overlap where repository policy permits. Pre-run inspection is not release readiness.
Final independent PASS and terminal successful required CI for the exact candidate may
arrive in either order without another review of identical source merely for sequencing;
new failures or material evidence invalidate affected conclusions and require correction.

In each repository, keep local and CI runtime versions, lockfile/install mode,
test settings and worker limits equivalent. Use narrowly scoped emulator exceptions
only when justified by a concrete environment constraint, recorded with affected settings, parity
gap and compensating evidence. Prefer standard hosted Linux where appropriate and
permitted only after verifying applicable allowance and an enforceable owner-approved
spend ceiling, including $0. If those facts are unavailable, retain the authorized
existing path or report required CI blocked. Preserve the same trust, required checks
and least privilege. INSTALL authority never permits CI configuration, billing or
native protection changes; issue work also needs applicable separate authority for them.
Record these verified facts in the existing profile command/CI/resource rows and issue
evidence; no new form is needed.

Cancel only an obsolete same-lane test-only candidate run where cancellation is
authorized, after checking its side effects and cleanup obligations. Keep unrelated runs,
required current-candidate checks, postmerge/deploy/migration jobs and any run with
unknown effects safe. A desired cost saving is not cancellation authority.

For each correction, make a compact validation-impact determination across only the
categories that could be affected: docs/workflow, UI/rendering, client state,
API/business logic, auth/access, persistence/schema, provider construction,
concurrency/retry, and build/config/dependencies. Run the defect regression and affected
integration. Repeat local build/type/schema checks only when realistically affected or
when CI leaves a gap. A full local duplicate needs a concrete recorded reason, such as
unavailable/incomplete CI, an instrumental concurrency reproduction, or a one-time
diagnostic baseline. For example, a backend retry correction can reuse UI observations
when rendering, client state, consumed API shape and access are unchanged; docs changes
do not invalidate provider mocks; retry logic does not invalidate schema/migration
evidence when its code, dependencies, state and behavior are unchanged.

For game visuals, open approved references before design and again during runtime
QA and independent review. Record what must match and tolerated differences.
Compare actual captures at supported sizes with references and observe motion.
Keep functional and visual acceptance separate. Missing evidence or a material
mismatch blocks visual acceptance. Unaffected UI evidence remains reusable.

For affected real UI behavior, exercise the preview/local interaction, including
relevant loading/error/permission states and mobile/desktop where affected. Screenshots
alone do not prove saving, routing or persistence. Provider-safe mocks/fixtures are
the default. Real production/provider acceptance needs release authority under
`AI_WORKFLOW_RELEASE.md`.

Each evidence item identifies:

- AC/invariant; source SHA or file/tree hashes and affected dependency footprint;
- relevant lockfile, generated output, build/config and runtime dependencies;
- environment/preview build and relevant data/provider state with timestamp;
- exact command or procedure, result and concise log/artifact reference;
- invalidation conditions and, if reused, why they do not apply to the new candidate.

A SHA alone does not freeze mutable external data/configuration. Recheck mutable
preconditions at action time. Invalidate evidence when its code, dependencies,
configuration, environment or relevant state changes. UI evidence is affected by
rendering, styles/assets, routing, client state, consumed response data and access
rules; an unrelated docs correction need not repeat a walkthrough. Unknown impact
requires targeted verification, not an unsupported reuse claim.

A new candidate commit always needs applicable new independent review and current-SHA
required CI. It does not erase every unaffected impact-based observation. Never relabel an old test run as
executed at the new SHA. Record its original identity and the reason it still applies.
Use a compact shared reuse reference and reason for observations with the same unchanged
footprint; do not repeat identical prose for each item.
Base changes require inspection of the new combined diff and affected evidence.

## 5. Independent review and corrections

Stabilize a commit and applicable UI evidence, then explicitly start a fresh
read-only `pw_reviewer` separate from both designer and implementer. Use this
role in every lane. For HIGH, verify applicable authorization, financial and
state integrity, concurrency, replay, compatibility, external effects and recovery. Use the draft PR diff where publication is permitted; when publication
would admit CI requiring prior review, supply the frozen local base/head diff instead.
This applies to initial publication and every correction/synchronization of an existing
draft. Publish only after section 4 admission prerequisites hold. Required checks may run
in parallel only under those rules and repository policy; their final exact-candidate
results and independent PASS are both required at readiness.
Supply contract/original reference, frozen design/amendments, base/head identities,
source locations and evidence index. The reviewer independently reads the actual full
relevant base-to-head diff and affected paths; implementer summaries are leads, not proof. The reviewer
must not edit or perform external writes. No self-review substitute.

Return one consolidated `PASS`, `CHANGES_REQUIRED` or `BLOCKED` with exact reviewed
base/head and inspection scope. The first review consolidates all reasonably visible
material defects; do not deliberately drip-feed findings across rounds. Findings must cite a path, realistic trigger,
incorrect result/impact and evidence with a bounded correction:

- BLOCKER: acceptance failure or credible severe/irreversible safety failure.
- SHOULD_FIX: material realistic in-scope defect caused or worsened by this change.
- DEFER: unrelated/pre-existing debt or optional improvement; does not block.
- IGNORE: unsupported speculation or style preference; does not block.

An actual acceptance failure blocks even if inherited from earlier code. Low
probability does not excuse credible catastrophic consequences. Preferences are not
scope amendments. If no blocking defect remains, return PASS without invented polish.

The worker accepts or contests findings with evidence and batches accepted corrections.
Re-run affected evidence, create the new candidate, obtain exact new required CI and
re-review under the same admission and overlap rules.
Normally retain the same independent reviewer for the correction diff, original
findings, directly affected callers/invariants and newly exposed defects. Start fresh
only for compromised independence, unreliable context, material redesign or a
significant base change. Do not perform routine rediscovery, reopen settled design,
search unrelated debt, or rotate reviewers merely because the SHA changed.

## 6. Convergence, continuation and stopping

Work authority covers as many bounded in-scope corrections as reasonably needed while
distinct defects are steadily eliminated. Track each defect plus attempted approach,
evidence and outcome; do not use a total review-round count as a kill switch. By default,
try the same failed approach at most three times, and never repeat it without new
evidence. Materially new evidence may justify one recorded bounded extension; handoffs
never reset attempt history automatically.

Escalate or stop when the same invariant repeatedly fails, the design is unstable, a
material dispute remains, a required capability is unavailable, or scope/safety
authority is reached. One focused escalation to the designer may resolve an actual in-scope
assumption failure. Do not stop merely because the SHA changed, CI must rerun, an
ordinary implementation choice is needed, or a contract-preserving test needs an
intentional update; never weaken meaningful assertions. Report a blocker with current
state/identity, proven facts, exact failure, attempts, smallest options and recommendation.

Create a continuation entry only for a genuine interruption, handoff or blocker. Include
repository plus issue/PR, branch/worktree/base/head, contract/design version, owner/
designer/reviewer IDs, valid and invalid evidence, remaining work, defect/approach
attempt evidence, exact permitted next action and authority boundary. The successor
re-verifies actual state and resumes the established lane without automatic rediscovery.
Keep one contract, one execution-design record, meaningful amendments only, compact
evidence/review, and one final release record. Do not require extra comments or a new
spec for every impact decision, poll, test or correction; update the concise existing section.

Positive stop: contract satisfied, required checks pass, independent review approves
the current candidate, and applicable release prerequisites are documented. Publish
one release record and stop polishing. Under a valid standing grant, route through
Patch authorization, release and bounded postchecks without a mandatory owner pause;
otherwise await direct owner authorization. Missing release prerequisites yield
“implementation reviewed; release blocked,” not “release ready.” Report only links,
candidate identity, review result, release authority/grant reference, blockers if any,
and production actions performed.

Append a small run-cost line to the canonical record: role invocations,
review/correction counts, repeated expensive commands + reason,
human interruptions + reason, tokens/cost only when actually exposed. Use existing run
metadata; absence means unmeasured, not zero. Never infer task cost from account-wide
quota percentages.
