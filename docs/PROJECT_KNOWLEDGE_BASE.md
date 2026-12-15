# Project Knowledge Base

**Team Arcade · Version 1.2.0 · Last updated 2026-12-15**

Repository [MyCassadaga/arcade](https://github.com/MyCassadaga/arcade) · Baseline [main at 7a7ea89](https://github.com/MyCassadaga/arcade/tree/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33) · Dates use Pacific time unless marked UTC.

**Start here when resuming.** Team Arcade is a shared browser arcade for coworkers. The owner values quick entry, privacy for participating hosts, faithful game-specific art and evidence from real play. The repository must carry the decisions a future conversation needs. This document and its companion records confer no implementation or release authority.

1. Read the applicable [agent instructions](../AGENTS.md) and [status](STATUS.md). Identify the revision you are working on. The installed workflow governs procedure and authority. The canonical issue holds the contract, execution decisions and evidence for issue work.
2. Match the request to [requirements](REQUIREMENTS.md), the relevant approved game record and [decisions](DECISIONS.md). Later owner direction and the version currently running may differ.
3. Check [architecture](ARCHITECTURE.md), source and tests on the target revision. If intent and implementation differ, document both and follow the [conflict procedure](../AGENTS.md#documentation-authority-and-workflow-compatibility). Continue unaffected authorized work.

[Overview](#1-project-overview) · [Status](#2-current-state) · [People](#3-stakeholders) · [Rules](#4-requirements-and-business-rules) · [Decisions](#5-decisions-and-rationale) · [Architecture](#6-technical-architecture) · [Implementation](#7-implementation-details) · [Risks](#8-known-issues-and-risks) · [Plans](#9-future-plans) · [Working preferences](#10-working-preferences) · [Sources and limits](#11-reference-materials) · [History](#12-decision-history)

## 1. Project Overview

Team Arcade began as a way for six or seven coworkers to play together in real time during a meeting. A first-time player should be able to go from a shared URL to the lobby in about ten seconds with a display name and room code. Each person plays from a phone or computer. Voice, video and discussion stay on the group's existing call. The host can run several games without losing the group or its running score.

The original MVP delivered the common room and two social games. Later work added repeatable solo puzzles, mixed solo/group play, temporary artwork, a privately prepared survey game and a large winter event. The established Cloudflare deployment also became a place to try standalone game ideas in small browser prototypes. These are distinct scopes. A new game need not fit a meeting format, but changes to shared infrastructure must preserve existing games and active rooms.

The arcade has no general account system, voice, chat, long-term cross-room profile or global leaderboard. Prompt and word decks ship with the application. A sealed per-game import and local puzzle summaries are limited exceptions. Separate standalone projects and external designer playtests do not extend Arcade's approved scope.

## 2. Current State

[Status](STATUS.md) records the verified baseline, deployment receipt, branch differences and open work. At this snapshot the shared application has eight public catalog games, hidden System Crawl and the [Penguin Panic event](spec/penguin-panic/PRODUCT.md) at `/holiday`. Its [approved 0.1.0 package](https://github.com/MyCassadaga/arcade/tree/679229bd3b3a2084cf5f10c6754460c02a4fd0f8/docs/spec/penguin-panic) governs the event. Dino Odyssey and Reindeer Dash remain separate prototypes.

An owner request, accepted design, passing test, merged change, deployment receipt and successful human playtest each establish different facts. Check the relevant evidence before describing something as complete.

## 3. Stakeholders

| Role | Responsibility and boundary |
|---|---|
| Project owner / requesting maintainer | Defines priorities, accepts concepts and scope, organizes playtests and has directly authorized specific historical releases. `MyCassadaga` owns the GitHub repository. The tracked profile does not establish a complete list of human release authorities. |
| Meeting host and participants | The host orchestrates rounds and can play. Everyone receives only their permitted view. The original audience is a small work team using mixed devices. |
| Survey preparer | Privately prepares the Two Truths deck so the host can participate blind. Real names, statements and answer keys stay outside the public repository. |
| Holiday organizer | Shares a reserved nonplaying stage over Zoom. Joins separately on a phone as an ordinary competitor. |
| Dino Odyssey and Reindeer Dash designers | Supplied separate game briefs, visual preferences and playtest direction. Their designer trials do not decide Arcade release scope. Personal details are omitted from this repository-facing record. |
| Codex primary, optional Patch coordinator, designer and independent reviewer | Maintain one implementation owner and separate design, verification and release responsibilities under the applicable branch workflow. |
| GitHub and Cloudflare | GitHub stores source, issues, PRs and CI evidence. Cloudflare runs the Worker, static assets, room storage, private drawing bucket and automatic builds. |

## 4. Requirements and Business Rules

[Requirements](REQUIREMENTS.md) preserves FR-001–015 and NFR-001–010. In ordinary rooms, an opaque token identifies a seat. The host orchestrates play without privileged access to answers. Preserve membership, score and each viewer's private state across reconnects. The ordinary limit is 12 persisted seats. Each game has its own eligibility and start rules.

Use the [game contract index](REQUIREMENTS.md#game-contracts) for player counts, exact rules, formulas, amendments and tests.

| Work area | Context to carry forward |
|---|---|
| [Social and creative games](REQUIREMENTS.md#social-and-creative-games) | Who Said That? protects authors, Impostor protects a secret word, Categories cancels normalized duplicates, and Shirt Fight pairs private drawings and slogans for timed voting. Reveal boundaries differ. |
| [Solo and mixed-mode puzzles](REQUIREMENTS.md#solo-and-mixed-mode-puzzles) | AFTERPRINT accepts all valid reconstructions. Star Garden preserves v1 random streams and supports simultaneous Cup play. Ghost Circuit uses 40 curated contracts, a separate legacy board and the approved illustrated concept. |
| [Two Truths and a Lie](REQUIREMENTS.md#two-truths-and-a-lie) | A private preparer creates a survey file for blind host participation. The first successful import seals it. Skip absent respondents. See the [requested scoring change](DECISIONS.md#two-truths-and-a-lie) before describing starting points. Never publish actual survey content. |
| [Penguin Panic](REQUIREMENTS.md#penguin-panic-holiday-event) | A separate nonplaying stage is shared over Zoom. The organizer can play privately on a phone. The event limit of 100 competitors does not change ordinary room capacity. |
| [System Crawl](SYSTEM_CRAWL.md) | A cooperative IT dungeon game retained for existing sessions. Keep the public entry hidden. |

## 5. Decisions and Rationale

[Decisions](DECISIONS.md) explains the fixed stack, server authority, solo launch, hidden content, private art storage, idle policy, event separation and significant reversals. Read dated package amendments before relying on early drafts. Preserve established gameplay during presentation work. An implementation discrepancy does not authorize a redesign.

## 6. Technical Architecture

[Architecture](ARCHITECTURE.md) is the platform interaction map. A React/Vite browser app talks to a same-origin Cloudflare Worker. One SQLite-backed Durable Object per room coordinates sessions, hibernating sockets, deadlines, validated commands and persistence before viewer-specific broadcasts. Pure TypeScript engines own rules. Private R2 holds temporary Shirt Fight drawings. Room state remains in SQLite.

## 7. Implementation Details

- [README](../README.md) gives prerequisites, local commands, checks and deployment boundaries. A merge or push to main triggers external automatic production publication.
- [Persistence](ARCHITECTURE.md#durable-persistence-model), [mutation order](ARCHITECTURE.md#state-mutation-sequence) and [interfaces](ARCHITECTURE.md#requests-sessions-and-private-data) describe tables, retention, retry rules, HTTP limits, socket envelopes and private imports.
- [Recovery](ARCHITECTURE.md#reconnection) documents session keys, backoff and terminal versus retryable failures. [Game implementation notes](ARCHITECTURE.md#game-specific-implementation) preserve random streams, versioning, draft recovery and event differences. Verify details against the source at the relevant commit.

## 8. Known Issues and Risks

[Known issues and risks](STATUS.md#known-issues-and-risks) distinguishes observed reports, possible code defects, unverified acceptance and conflicting statements. In particular, distinguish the Shirt Fight iPhone report from the potential replay failure and the owner's latest Two Truths request from the opening score applied on main.

## 9. Future Plans

[Outstanding work](STATUS.md#outstanding-work) separates open product requests, prototype playtests, six game proposals and deferred ideas. The [post-MVP backlog](BACKLOG_AFTER_MVP.md) is a list of possibilities. No roadmap priority or standing assignment follows from inclusion.

## 10. Working Preferences

1. **Establish context before changing anything.** Find the repository root, read the complete applicable [AGENTS.md](../AGENTS.md) chain and [repository profile](AI_REPO_PROFILE.md), then verify branch, worktrees and current issue/PR state. Reconfirm after handoff or compaction. Preserve local work, original requests and the canonical continuation record. Reuse settled decisions.
2. **Use the workflow on the actual target.** Older branches may predate the [installed workflow](STATUS.md#workflow-versions). Follow the applicable managed instructions. Report conflicts or missing capabilities at the relevant gate. Never infer a model switch or independent review from a role name.
3. **Keep permission boundaries distinct.** Advice, drafting an issue, filing it, working it and shipping it are separate. Use `create-issue-packet` for packets, `work-issue` for “Work issue X”, [issue workflow](AI_ISSUE_WORKFLOW.md) only for issue work, [coordinator guide](AI_WORKFLOW_COORDINATOR.md) for Patch, and [release guide](AI_WORKFLOW_RELEASE.md) when planning or executing release. Verify project-scoped roles and the installation receipt. Do not load retired workflow instructions. Use native agents, never external model APIs, model-running Actions or labels as delegation.
4. **Protect scope and production.** Authorized issue work covers scoped edits, safe local/preview validation, ordinary corrections, feature branch and draft PR. Verify any active standing owner-to-Patch grant or obtain applicable direct owner authority for production actions. Old “ship it” messages applied to their particular candidates. Never infer permission to inspect live data, log in, change providers, purchase assets, migrate, merge, deploy or recover. No reusable standing grant was verified in this review.
5. **Verify behavior at the right boundary.** Auth, projections, room persistence, scoring, RNG, concurrency, replay, timers, migrations and release configuration are sensitive. Test pure rules and invalid inputs, Worker authorization/eviction/retries and isolated browser journeys. Check what each viewer actually receives. Record exact revision, tests, scope of observations and unresolved limits. Update existing interaction maps when behavior changes. Keep design, correction and re-review under the applicable workflow.
6. **Treat visual fidelity as a requirement from the first playable scene.** Open real approved references before visual work and again during QA. Record composition, scale, character prominence, materials, type, color, lighting, mood, camera, movement and tolerated changes. Inspect representative desktop and phone runtime states side by side with references and observe motion. Any required independent reviewer must open affected evidence. Refresh invalidated evidence, reuse unchanged evidence with its identity. Separate functional, visual and human playtest acceptance. A build, color match or static concept alone is insufficient. No cross-game restyling.
7. **Ghost Circuit has extra controls.** Read all three package files and the [actual concept](spec/ghost-circuit/visuals/ghost-circuit-concept.png). Cite the approved version, milestone, requirement IDs and tests. At 1440×900 preserve the large inked city/cabinet, 550–600 px board left, worn paper dossier and 220–280 px courier right, cream inventory cards and ochre Execute plate. At 390×844 and 320 px preserve the 100–140 px portrait, readable paper and live controls, with 48 px cells at 320 px. Check planning, selection, failure, success and playback. The owner rejected postponing the illustrated identity. Record authorized scope changes in PRODUCT.md.
8. **Communicate in playable terms.** Give the entry path, participant counts, host steps, actual device coverage, current release state and the exact remaining decision. The owner often tests remotely on a phone. Distinguish a local preview from the deployed site. Keep real survey contents private even in a handoff.

## 11. Reference Materials

### Source and maintenance guide

The Project Knowledge Base is the primary reference for durable project knowledge and continuity. It records project context, people, working preferences and historical source coverage. The active issue defines the authorized scope of the current change. [README](../README.md#documentation) indexes the companion records. [Permanent operating instructions](../AGENTS.md#permanent-project-operating-instructions) identify which document to maintain for each change. Keep detailed rules in the existing game specifications and preserve their approval history.

| Source | Use |
|---|---|
| [Repository](https://github.com/MyCassadaga/arcade) · [issues](https://github.com/MyCassadaga/arcade/issues) · [PRs](https://github.com/MyCassadaga/arcade/pulls) · [main history](https://github.com/MyCassadaga/arcade/commits/main/) | Refresh status after this snapshot. Check issue bodies **and** later comments, merge identities and build records. |
| [README](../README.md) · [master spec](MASTER_BUILD_SPEC.md) · [requirements](REQUIREMENTS.md) · [bootstrap prompts](../codex-prompts/) | Setup, expected behavior and original constraints. The three prompts record the historical build sequence. |
| [Main architecture](https://github.com/MyCassadaga/arcade/blob/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33/docs/ARCHITECTURE.md) · [main protocol](https://github.com/MyCassadaga/arcade/blob/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33/docs/PROTOCOL_AND_STATE.md) · [security/testing](SECURITY_TESTING_OPERATIONS.md) | Interaction maps, boundaries and test expectations. Check the actual dispatch paths and schemas for later amendments. |
| [Visual standard](GAME_VISUAL_FIDELITY.md) · [Ghost assets and provenance](../apps/web/public/ghost-circuit/asset-manifest.json) · [Two Truths evidence](spec/two-truths/EVIDENCE.md) · [Penguin rehearsal](https://github.com/MyCassadaga/arcade/blob/679229bd3b3a2084cf5f10c6754460c02a4fd0f8/docs/spec/penguin-panic/TECHNICAL_PLAN.md) | Visual contracts, test identities and evidence limitations. Use the [game contracts](REQUIREMENTS.md#game-contracts) for rule references. |
| [System Crawl](SYSTEM_CRAWL.md) · [hide request #14](https://github.com/MyCassadaga/arcade/issues/14) | Retained cooperative IT dungeon game, four map cards, six incidents, 18 fixed maps, seeded replay, separate adapter. Preserve hidden status. |
| [Main project roles](https://github.com/MyCassadaga/arcade/tree/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33/.codex/agents) · [main repo skills](https://github.com/MyCassadaga/arcade/tree/7a7ea89d3d050aa01ac0f6e6a2577f5c043f4c33/.agents/skills) | Resolve actual task procedures from the applicable checkout. |

### Conversation provenance and limits of review

The following titles locate original decisions if the owner's history remains available. The operational details live in this repository set so the threads are optional.

- **ChatGPT** — *Suggest A Team Game* (original audience and three-prompt Cloudflare kit), *Design System Crawl RPG*, *Plan New Arcade Games* (hide decision and automatic publishing), *Write Shirt Fight Issue Packet*, *Game idea for 100 users* (winter brainstorm) and *Game Prompt Questions* (the two 3D designer briefs). Use the later issue, PR or approved package where an idea evolved.
- **Codex** — The initial consolidation located 19 archived Arcade threads, including the bootstrap and architecture inspection, System Crawl, workflow installation and upgrades, issues 1/19/22, the Shirt Fight packet and Safari report, idle connections, two Star Garden threads with the same initial request, Ghost Circuit follow-up, Two Truths review, the two 3D prototypes and the holiday brainstorm/build. The separate *Explore AI strengths for arcade game* conversation supplied the original Ghost Circuit direction. The original consolidation and follow-up framework requests on 2026-12-15 supplied the preservation scope and permanent operating instructions.
- **Repository and GitHub** — Before [#57](https://github.com/MyCassadaga/arcade/issues/57), the initial consolidation inspected the file inventories, first-parent history, relevant branch differences, instructions, specifications, configuration, selected application and test source, and GitHub records across 24 issues and 32 PRs. Examined release and review comments where available. The review was selective at the level of individual files, commits, tool outputs, generated assets and CI logs.
- **Access limits** — History discovery used available local Codex metadata and matching ChatGPT titles. It cannot rule out deleted, unsynced, differently titled, private or other-host conversations. Some turns were interrupted, empty or attachment-only. The Reindeer opening was recoverable from its preview, design record and related planning conversation. Some ChatGPT messages omitted attachment contents. Only the user turn was returned for *Write Shirt Fight Issue Packet*. The resulting design is preserved in issue #22. The original private Two Truths preparation and any actual deck were outside this review. Standalone Dino files, unrelated projects, historical ZIP contents, temporary reference uploads, local capture collections and provider dashboards were not independently audited. No attempt was made to recover secrets or survey data.
- **Evidence limits** — The initial consolidation used historical acceptance records and GitHub checks. It did not run games, rerun CI, reproduce device observations, reapprove art or test production. See [#57](https://github.com/MyCassadaga/arcade/issues/57) for the documentation integration checks. Recheck current state before relying on time-sensitive findings. Update the snapshot date, baseline, open work and history together when refreshing this record.

## 12. Decision History

The [changelog](CHANGELOG.md#project-milestones) preserves the dated timeline, original issues, commits, PRs and release evidence. [Decisions](DECISIONS.md#changes-in-direction) records why an earlier approach was limited, rejected or replaced. Use [status](STATUS.md) to check whether the replacement reached main.

### Knowledge base revisions

| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-12-15 | Original standalone consolidation of repository and accessible conversation history. The initial document was an uncommitted local Markdown file. |
| 1.1.0 | 2026-12-15 | Revised in place at the owner's request. Preserved the project context, stakeholders, working preferences and provenance here. Transferred detailed rules to Requirements, technical records to Architecture, rationale to Decisions, current gaps and plans to Status and the timeline to Changelog. The repository set is intended to be read together. |
| 1.2.0 | 2026-12-15 | Reconciled the framework against main in [#57](https://github.com/MyCassadaga/arcade/issues/57). Clarified documentation authority, distinguished the prototype branches and linked the approved holiday package. |

When refreshing this record, update the relevant source and evidence in the same change, date the revision and adjust the links if a section moves. A new document version does not by itself approve any product change.
