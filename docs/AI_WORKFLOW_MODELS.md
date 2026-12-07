# Role dispatch and shared model settings

`portable-workflow/models.toml` under the effective Codex home supplies the model ID
for each new portable workflow dispatch on that host. `execution` covers Patch
coordination, the sole worker and routine review. `advanced` covers design and HIGH
review. In each repository, `.codex/agents/pw_*.toml` supplies role instructions,
default reasoning effort and the requested sandbox.

| Role | Model key | Default effort | Assignment |
|---|---|---|---|
| `pw_coordinator` | `execution` | medium | Patch routing and standing-grant release decisions |
| `pw_worker` | `execution` | high | Sole implementation owner and ordinary corrections |
| `pw_designer` | `advanced` | medium | Read-only substantive discovery, design or focused escalation. Use high for difficult sensitive design. |
| `pw_reviewer` | `execution` | medium | Separate read-only ROUTINE/STANDARD final review |
| `pw_reviewer_high` | `advanced` | high | Separate read-only HIGH final review, independent of the designer and worker |

## Initialize once, then edit one file

From an installed repository root with Python 3.11 or newer, run this on each host
where Codex dispatches work. Create the file only on explicit owner request.

```sh
python3 .codex/portable-workflow/models.py init
```

`init` prints the path and creates an initial selection only if the file is absent.
It preserves an existing file, including if its settings need repair. To change models,
edit the two quoted top-level assignments, `execution` and `advanced`, in the printed
file outside your repositories. With `CODEX_HOME` unset or empty the path is
`~/.codex/portable-workflow/models.toml`. A set `CODEX_HOME` must be absolute after
home expansion and can contain spaces. On systems where the settings filesystem
cannot create hard links, create the file with the two quoted native IDs in an editor.
Use the host path seen by the actual Codex tool process. Separate Codex homes, remote
workspaces, containers and other computers each need accessible settings; update
or sync the file intentionally when using multiple hosts. Installer commands only
manage repository files and the recovery stage.

Run `resolve` afresh before each new portable workflow dispatch. A settings edit
applies to subsequent dispatches across all upgraded repositories using that file.
It leaves active agent contexts, the account default, and project or named-profile
launch preferences in effect. The resolver reports missing, invalid or unreadable
settings. Use native client metadata to check that the chosen model and effort can
run. When the client exposes an authoritative complete model inventory, pass one
`--available-model ID` per available ID to `resolve` to reject a missing configured
ID. Account availability and overrides are verified on the native client.

## Dispatch once and verify the effective role

1. In the repository root, resolve the role for the current assignment. For example:

   ```sh
   python3 .codex/portable-workflow/models.py resolve pw_worker
   python3 .codex/portable-workflow/models.py resolve pw_reviewer_high
   python3 .codex/portable-workflow/models.py resolve pw_designer --designer-high
   ```

   JSON includes `role`, `lane` and `source`, the role's `sandbox_mode` and
   `role_instructions`, and `spawn_parameters` containing the exact model and
   reasoning effort. Compare the actual current chat's client-reported model and
   effort to the worker parameters before assigning it implementation ownership.
   An authorized primary can implement if it matches, observes the role instructions
   and effective controls, and is the sole worker. If it differs or cannot be verified,
   delegate the sole worker through native dispatch.
   A live chat's name, a repo config file, or its own model claim cannot verify this.
2. Use the native custom-agent selector when it can pair the project role with
   explicit effective model and effort. Supply both values from the resolver and
   check that any named profile or native override actually honors them. Otherwise
   use explicit native spawning in a fresh context and transfer the exact role
   instructions. `native_only_role_settings` lists any additional settings in the
   project role. Inspect those fields in the role TOML. The generic call below does
   not transfer them. Use a native context that applies those settings or verify that
   the effective host controls already provide equivalent restrictions. If equivalence
   cannot be verified, stop at the affected dispatch gate. The resolver reports field
   names without printing values from additional settings.

   For a compatible desktop `spawn_agent` context, populate the arguments as shown
   below, substituting the two values from `spawn_parameters` and the full
   `role_instructions`. Use that role's sandbox on clients that expose it.

   ```json
   {
     "task_name": "pw_reviewer_high",
     "fork_turns": "none",
     "model": "<spawn_parameters.model>",
     "reasoning_effort": "<spawn_parameters.reasoning_effort>",
     "message": "<role_instructions>\n\n<compact review handoff with repository root and exact base/head>"
   }
   ```

   A named-only spawn needs an independently verified effective model and effort
   matching the current resolution before it counts. When a fresh coordinator is
   needed, resolve `pw_coordinator` the same way. The resolved role or model alone
   conveys no Patch identity or standing release authority.
3. Supply the repository root, source request and contract reference, relevant
   evidence, authority, branch/base/head, assignment, output and stop conditions.
   Use the approved scope and valid evidence. Designers and reviewers inspect the
   relevant source independently in their own context. Use a fresh independent HIGH
   reviewer for the initial final review and retain the same reviewer for corrections
   when possible under the existing issue procedure. Keep one implementation owner.
4. Record source, agent/run ID, requested model/effort and client-reported effective
   metadata when exposed. Distinguish requested configuration, accepted native call
   and observed execution. Report missing metadata or a mismatch accurately. If the
   client exposes no sandbox override, a fresh spawn may inherit the host permissions.
   Role instructions still prohibit edits and external writes for designers and
   reviewers. A read-only instruction is a behavioral boundary. A repository may also
   require host-enforced read-only permissions. Verify enforcement before accepting
   such a dispatch or stop at that gate. A coordinator whose role tightens the sandbox
   to read-only returns `requires_enforced_role_sandbox: true`. Use that coordinator
   only where read-only enforcement can be verified. Preserve its restricted write
   authority for issue publishing and release. It can route an exact covered action to
   the existing sole worker under the designated Patch identity and active grant when
   the applicable rules allow that handoff. If a required approval or action exceeds
   the coordinator's controls and no authorized route is available, report the blocker.
   Effective platform controls always apply.

If a required model or role capability is unavailable, identify the role, configured
model and effort, and the exact client failure. Ask the owner to update the relevant
shared key or use an eligible native context when needed. Stop before material
edits depending on unavailable design, or at implementation/review if that required
role cannot start. Preserve valid work and evidence. Never silently inherit or
substitute a model or claim readiness after a missing independent review. An alternate
client must preserve all required role controls; a switch within the original context
cannot provide independent review. The workflow uses no external model APIs or
model-calling GitHub Actions.

Advice/questions remain read-only and do not amend active scope. Drafting, requested
filing and Work authority remain distinct. Simple questions and filing an
already-written ticket need no model handoff. For substantive discovery or ticket
shaping through Patch, use the configured read-only designer. The authorized publisher
makes durable issue writes. A separate verified advanced-model chat is optional.
Reuse a current substantive design when it meets the contract, source, invariants
and design gate in `AI_ISSUE_WORKFLOW.md`. Discovery alone cannot satisfy that gate.
Straightforward authorized Work can go directly to Patch without a preparatory chat
or manual model switch. Patch preserves the sole worker and follows
`AI_WORKFLOW_COORDINATOR.md`. Release approval follows `AI_WORKFLOW_RELEASE.md` and
requires the existing action/target authority. Labels neither execute models nor
self-authorize work or release.
