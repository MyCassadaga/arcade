<!-- portable-codex-workflow:begin -->
## Portable Codex workflow v4.0

For issue packets use `create-issue-packet`; for “Work issue X” use `work-issue`,
including work delegated by the configured coordinator under verified issue authority.
For Patch coordination, read `docs/AI_WORKFLOW_COORDINATOR.md`; it routes authorized
work and does not replace the issue, review or release procedures.
Read `docs/AI_ISSUE_WORKFLOW.md` only for issue work; read its linked release guide
only when planning or executing release. Repository facts live in
`docs/AI_REPO_PROFILE.md`; verify relevant facts against source. Existing local
instructions still apply. Report a material conflict instead of silently choosing
weaker controls. Archived workflow files are historical, not active procedure.

Advice and questions authorize read-only inspection/reporting; they do not amend active
scope. Drafting a packet, requested filing and Work authority are distinct. Preserve
the original request and the compact issue contract. Installed workflow
files and their receipt normally remain version controlled. Work authorization
covers in-scope edits, safe local/preview validation, ordinary corrections, a
feature branch and draft PR. It does not itself authorize product expansion or
release actions. `AI_WORKFLOW_RELEASE.md` defines direct owner authorization and
standing owner-to-Patch delegation for reviewed merge, deployment, production,
provider, configuration, migration and recovery actions. Respect platform permissions
and separately authorized action boundaries.

Keep one active issue/release scope per target and one implementation owner, branch
and draft PR. Reconcile overlapping prior work before dispatch and verify completion
before starting the next scope. The primary chat owns direct implementation by
default. Use native delegation with no model or effort overrides. Explicitly
delegate substantive design when required to `pw_designer` and final review to a
fresh independent read-only `pw_reviewer` under `docs/AI_WORKFLOW_MODELS.md`.
The reviewer inspects the actual diff at the exact base and head. HIGH risk
requires deeper verification with the same reviewer role. Never self-review.

After handoff/compaction, reconfirm this instruction chain and resume the canonical
issue's continuation record. Reuse valid evidence and settled decisions. When the
contract, required checks and current-candidate independent review are complete, follow
the release guide: route through Patch automatically under a valid standing grant, or
await direct owner authority when no grant applies. Release-ready requires known
applicable prerequisites; otherwise report implementation reviewed and release blocked.
<!-- portable-codex-workflow:end -->

## Game visual fidelity

For visual planning, implementation or review of any Arcade game, read
[docs/GAME_VISUAL_FIDELITY.md](docs/GAME_VISUAL_FIDELITY.md) and the applicable
approved game design/reference files. Apply the standard within the authorized
scope and existing issue/review workflow.

<!-- BEGIN DEVELOPMENT-SPEC:MANAGED -->
## Ghost Circuit development specification

Paths below are relative to the repository root, not the current subdirectory.
Before planning, implementing, or reviewing Ghost Circuit changes, read:

1. `docs/spec/ghost-circuit/PRODUCT.md` — goal, scope, requirements, and the authoritative
   package version and approval/change record.
2. `docs/spec/ghost-circuit/DESIGN.md` — interaction rules, visual direction, components,
   asset production, and the referenced concept files under `docs/spec/ghost-circuit/visuals/`.
3. `docs/spec/ghost-circuit/TECHNICAL_PLAN.md` — stack, tool access, architecture, milestones,
   validation, delivery, and handoff status.

Read the actual files; do not rely on earlier chat summaries. For implementation,
identify the approved baseline, applicable requirement IDs, milestone, and
acceptance checks before coding. If files, approval, or needed capabilities are
missing or conflicting, report the specific blocker; do not invent a substitute.
Draft requirements can be discussed but are not an approved implementation scope.

Keep approved choices fixed. Do not expand scope, substitute the stack or asset
pipeline, or redesign for preference. Raise a specific correctness, security,
reliability, or explicit requirement issue before a change; record authorized
changes in PRODUCT.md. Keep optional improvements deferred.

This block supplements existing repository instructions; it does not override
their authority, ownership, security, review, implementation, or release rules.
Spec approval is not permission to purchase, deploy, or start implementation.
Surface conflicts for resolution rather than silently choosing one policy.

Verify behavior, visuals, and interaction using the specified evidence; label
untested work honestly. Do not treat a concept image or a successful build as
proof that the product is complete. Report the requirement IDs and actual tests
or reviews behind each completion claim.
For Ghost Circuit visual work, open `docs/spec/ghost-circuit/visuals/ghost-circuit-concept.png`
and apply the concept-fidelity contract in DESIGN.md section 8. Inspect real desktop/phone
screenshots beside that reference before reporting visual success. Preserve composition,
character prominence, physical materials and atmosphere; passing functional checks or
matching colors alone does not satisfy this requirement.

<!-- END DEVELOPMENT-SPEC:MANAGED -->

## Permanent Project Operating Instructions

Use the most recent approved [Project Knowledge Base](docs/PROJECT_KNOWLEDGE_BASE.md)
and its companion documents as the primary references for Team Arcade. Check the
target branch and revision before drawing conclusions. Use [current status](docs/STATUS.md)
to distinguish released behavior, pending work and open questions. A prior chat
may be unavailable. Preserve the context a future contributor will need in the repository.

### Documentation authority and workflow compatibility

The knowledge base and its companion records provide project context, established
requirements, decisions and implementation knowledge. Approved game specifications
and their authorized amendments govern the relevant product scope and acceptance
criteria. Verify actual behavior against the repository at the relevant revision.

The installed Portable Codex Workflow governs work authorization, issue execution,
delegation, validation, independent review and release. For issue work, keep the
contract, execution decisions, evidence, approvals and continuation in the
canonical issue. Link to that record from the affected documentation.

Maintain documentation as part of the applicable work. This adds no separate
approval or review process. It does not expand scope or grant release authority.
Surface material conflicts and follow the existing workflow to resolve them.

Treat confirmed decisions and implementation approaches as established. Before
proceeding with a request that conflicts with a requirement or approved design,
identify the conflict and cite the applicable sources. Unless the owner clearly
intends to change that decision, ask for confirmation before developing a
replacement. An incorrect premise does not authorize a change of direction.
If a significant correctness, security, reliability or requirements problem
emerges, report it and its impact. Follow the applicable change and approval
process. Never silently override a settled choice.

Use source, schemas, migrations, configuration and tests to check implementation
against approved intent. Record discrepancies with evidence in
[STATUS](docs/STATUS.md). Identify newer conflicting information and seek
clarification where needed. Keep proposals, owner requests,
approved scope, implemented changes, merges and verified releases distinct.

### Documentation maintenance

When a significant decision is made, a requirement changes, an issue is resolved,
a milestone is completed or application behavior changes, identify the affected
records and update them alongside the work. Update only the owning records and link
from related records. Preserve stable IDs and prior rationale.

| What changed | Where to record it |
|---|---|
| Purpose, scope, stakeholders or working preferences | [Project Knowledge Base](docs/PROJECT_KNOWLEDGE_BASE.md) |
| Setup, local commands, navigation or documentation index | [README](README.md) |
| Expected behavior, business rules or acceptance criteria | [Requirements](docs/REQUIREMENTS.md) and the applicable game specification or package approval record |
| Runtime interactions, data, integrations or compatibility | [Architecture](docs/ARCHITECTURE.md) and [Protocol and State](docs/PROTOCOL_AND_STATE.md) as applicable |
| Approved choice, rationale, rejection or supersession | [Decisions](docs/DECISIONS.md), with the date and original approval source |
| Current delivery, open work, risk, discrepancy or verification gap | [Status](docs/STATUS.md), with the relevant revision, evidence and remaining question |
| Significant implementation or documentation milestone | [Changelog](docs/CHANGELOG.md), distinguishing unreleased work from delivery |

Date material revisions. Cite source paths, requirement IDs, tests, commits or
issue records as available. Preserve superseded history with its replacement
clearly identified. Mark missing evidence and unresolved questions. Keep private
survey data, answer keys, credentials and session tokens out of these records.
This index supplements the existing workflow and game-specific approval records.
