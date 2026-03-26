---
name: agent-prompt-packs
overview: Ready-to-paste agent prompts for four different multi-agent execution strategies, tailored to this repo’s refactor hotspots and conflict points.
todos:
  - id: choose-plan
    content: Pick one of the four plans based on speed vs safety vs long-term ownership
    status: pending
  - id: spawn-wave-one
    content: Launch the first wave of agents using the ready-to-paste prompts for the chosen plan
    status: pending
  - id: review-foundations
    content: Review and merge shared contract changes before launching broad migrations or component splits
    status: pending
isProject: false
---

# Agent Prompt Packs

Use these prompts to spawn agents against the repo’s known cleanup tracks from `[.cursor/REFACTORING_PLANS.md](.cursor/REFACTORING_PLANS.md)` and `[.cursor/rules/codebase-confusion.mdc](.cursor/rules/codebase-confusion.mdc)`.

## Shared Rules

- Apply to every agent prompt:
- No behavior changes and no new features.
- Preserve existing UX and API contracts unless the prompt explicitly says to align to the canonical repo contract.
- Read and follow `[.cursor/REFACTORING_PLANS.md](.cursor/REFACTORING_PLANS.md)`, `[AGENTS.md](AGENTS.md)`, and `[.cursor/rules/codebase-confusion.mdc](.cursor/rules/codebase-confusion.mdc)` before editing.
- Run only the minimum validation relevant to touched files.
- Do not touch files outside the listed ownership unless required for imports/exports.
- If you discover another agent is likely editing the same shared file, stop and report the conflict.

## Global Hot Files

- Single-owner files unless a prompt explicitly assigns them:
- `[src/app/routes.tsx](src/app/routes.tsx)`
- `[src/app/store/slices/leads.ts](src/app/store/slices/leads.ts)`
- `[src/app/types/model/base.ts](src/app/types/model/base.ts)`
- `[src/app/types/model/plays.ts](src/app/types/model/plays.ts)`
- Shared barrel exports under `[src/app/types/](src/app/types/)`

## Plan 1: Lowest-Risk Phased Cleanup

### Agent 1 Prompt

```text
Task: Plan 1 Phase 1A - Play ID semantics and naming foundation
Goal: establish canonical play/company/instance naming without changing behavior.

Before editing:
- Read .cursor/REFACTORING_PLANS.md, .cursor/rules/codebase-confusion.mdc, AGENTS.md.
- Focus on the canonical naming and ID semantics in the refactoring doc.

Files you may own:
- src/app/types/model/plays.ts
- src/app/store/slices/leads.ts
- src/app/components/PlayFilter/index.tsx
- any directly related type export file only if needed

Deliverables:
- Add or align PlayInstanceId and CompanyPlayId type aliases.
- Document when playInstanceId vs companyPlayId should be used.
- Introduce selectedPlayInstanceId semantics in the leads slice as an alias or safe replacement for selectedPlayId.
- Add concise inline semantics documentation in PlayFilter.
- Keep backward compatibility where practical.

Do not:
- Change route files.
- Refactor UI structure.
- Change behavior of filtering.

Validation:
- Run targeted type/lint checks only for touched files if feasible.

Report back with:
- files changed
- semantic decisions made
- any callers that still need migration in later waves
```

### Agent 2 Prompt

```text
Task: Plan 1 Phase 1B - Settings routes and navigation foundation
Goal: make settings paths canonical and remove route ambiguity.

Before editing:
- Read .cursor/REFACTORING_PLANS.md, .cursor/rules/codebase-confusion.mdc, AGENTS.md.
- Review the canonical route structure in the refactoring doc.

Files you may own:
- src/app/routes.tsx
- src/utils/constants/settings-routes.ts
- src/features/pages/Settings/Overview/index.tsx
- src/features/layouts/SettingsLayout/index.tsx

Deliverables:
- Create a SETTINGS_ROUTES constant if it does not already exist.
- Remove duplicate watchlist route while preserving intended dashboard and configure routes.
- Replace hardcoded settings overview URLs with canonical settings route constants.
- Make SettingsLayout nav align with the available settings routes, including missing items like email accounts, linkedin accounts, and hubspot if they exist as pages.

Do not:
- Touch play ID semantics.
- Make visual redesign changes.

Validation:
- Run targeted checks for touched files.

Report back with:
- canonical routes created or updated
- dead or conflicting routes removed
- any remaining settings pages that still use hardcoded paths
```

### Agent 3 Prompt

```text
Task: Plan 1 Phase 2A - Create canonical useCompanyId hook and migrate first consumers
Goal: replace ad hoc company ID logic with a single hook.

Before editing:
- Read .cursor/REFACTORING_PLANS.md and .cursor/rules/codebase-confusion.mdc.
- Search for activeCompany?.id, user?.company?.id, and companyId useMemo patterns.

Files you may own:
- src/app/hooks/use-company-id.ts
- a small first batch of consumer files you identify, preferably high-value pages

Deliverables:
- Create useCompanyId with documented superadmin vs user company semantics.
- Migrate a safe first batch of consumers.
- Keep behavior stable and avoid broad churn.

Do not:
- Change routes.
- Edit leads slice unless absolutely required for imports.
- Touch persona typing cleanup.

Validation:
- Run targeted checks for touched files.

Report back with:
- hook API
- migrated consumers
- remaining migration list grouped by feature area
```

### Agent 4 Prompt

```text
Task: Plan 1 Phase 2B - Persona and play typing cleanup
Goal: reduce high-risk any usage in persona/play configuration surfaces.

Before editing:
- Read .cursor/REFACTORING_PLANS.md, .cursor/rules/codebase-confusion.mdc, AGENTS.md.
- Inspect persona-related types before changing component props.

Files you may own:
- src/features/pages/Dashboard/Configuration/components/PersonaManagement/index.tsx
- src/features/pages/Dashboard/Configuration/components/PersonaEditModal/index.tsx
- src/app/components/PlayFilter/index.tsx
- src/features/pages/Dashboard/Configuration/components/TrackListPersonaModal/index.tsx
- directly related local type files only if needed

Deliverables:
- Replace obvious any usage with concrete domain types, PlayInstanceId, CompanyPlay, PersonaFilterParameter, or Record<string, unknown> where narrowing is required.
- Avoid introducing unsafe assertions.
- Keep all UI behavior unchanged.

Do not:
- Refactor component structure beyond small type-oriented cleanups.
- Edit shared global model files unless unavoidable.

Validation:
- Run targeted checks for touched files.

Report back with:
- anys removed
- new local/shared types introduced
- remaining weakly typed boundaries that need a foundation change
```

### Agent 5 Prompt

```text
Task: Plan 1 Phase 3A - Split CampaignCreationDialog into orchestrator + steps
Goal: decompose the large wizard while preserving behavior exactly.

Before editing:
- Read .cursor/REFACTORING_PLANS.md, AGENTS.md, and component rules.
- Map existing step keys, step config objects, and per-step state before extracting.

Files you may own:
- src/features/pages/Dashboard/OutreachBot/components/CampaignCreationDialog/**

Deliverables:
- Keep index.tsx as orchestrator only.
- Extract step components under steps/.
- Extract step constants and wizard types into separate files.
- Preserve create/edit/copy flows and existing props contracts.

Do not:
- Redesign the wizard.
- Change step ordering or labels unless required to preserve existing config.
- Touch unrelated outreach files.

Validation:
- Run targeted checks for this component subtree.

Report back with:
- final file structure
- state ownership model
- any follow-up areas still too large
```

### Agent 6 Prompt

```text
Task: Plan 1 Phase 3B - Split PlayConfigSidebar into shell + hook + sections
Goal: reduce state and logic density in the play config sidebar.

Before editing:
- Read .cursor/REFACTORING_PLANS.md and component rules.
- Confirm the current canonical component path and naming before editing.

Files you may own:
- src/app/components/PlayConfigSidebar/**
- if the repo still uses the old path, report it before proceeding broadly

Deliverables:
- Extract local state and handlers into usePlayConfigState.
- Keep the top-level component focused on layout/composition.
- Reuse existing subsection components where possible.

Do not:
- Change product behavior.
- Rename imports across the repo unless this prompt explicitly needs a path fix and no other agent owns it.

Validation:
- Run targeted checks for this component subtree.

Report back with:
- extracted hook shape
- components reused vs created
- remaining hotspots inside the sidebar
```

### Agent 7 Prompt

```text
Task: Plan 1 Phase 3C - Split Unibox page into page shell, hooks, and leaf components
Goal: reduce the main Unibox file to orchestration and layout.

Before editing:
- Read .cursor/REFACTORING_PLANS.md and the repo’s React/component rules.
- Identify table logic, filter logic, and data-fetching boundaries.

Files you may own:
- src/features/pages/Dashboard/Unibox/**

Deliverables:
- Extract hook(s) such as useUniboxData and useUniboxFilters if justified.
- Move table/filter/search responsibilities into focused components.
- Keep index.tsx small and readable.

Do not:
- Change user-visible behavior.
- Touch unrelated dashboard modules.

Validation:
- Run targeted checks for the Unibox subtree.

Report back with:
- extracted modules
- state ownership boundaries
- any hidden coupling that remains
```

## Plan 2: Contract-First Burst

### Agent 1 Prompt

```text
Task: Plan 2 Wave 1A - Play contract owner
Goal: establish the canonical play/company/instance ID contract for the repo.

Own only:
- src/app/types/model/plays.ts
- src/app/store/slices/leads.ts
- src/app/components/PlayFilter/index.tsx
- directly related exports if needed

Deliverables:
- canonical aliases and docs for PlayInstanceId and CompanyPlayId
- selectedPlayInstanceId semantics in the leads slice
- concise PlayFilter semantics documentation

Rules:
- no behavior changes
- preserve backwards compatibility where feasible
- do not touch routes or settings

References:
- .cursor/REFACTORING_PLANS.md
- .cursor/rules/codebase-confusion.mdc
- AGENTS.md
```

### Agent 2 Prompt

```text
Task: Plan 2 Wave 1B - Settings route contract owner
Goal: establish the canonical settings route contract and remove route duplication.

Own only:
- src/app/routes.tsx
- src/utils/constants/settings-routes.ts
- src/features/pages/Settings/Overview/index.tsx
- src/features/layouts/SettingsLayout/index.tsx

Deliverables:
- SETTINGS_ROUTES constant
- duplicate watchlist route removed safely
- settings overview and settings nav updated to the canonical constants

Rules:
- no UI redesign
- no changes outside settings and routes
- treat routes.tsx as single-owner

References:
- .cursor/REFACTORING_PLANS.md
- .cursor/rules/codebase-confusion.mdc
```

### Agent 3 Prompt

```text
Task: Plan 2 Wave 1C - Company ID contract owner
Goal: create the single canonical company ID abstraction for API consumers.

Own only:
- src/app/hooks/use-company-id.ts
- the smallest set of support imports/selectors required

Deliverables:
- useCompanyId hook with documented semantics for superadmin vs regular user
- no broad callsite migrations yet unless one example consumer is needed to prove the contract

Rules:
- no route changes
- no persona typing cleanup
- keep this focused on the contract, not full migration

References:
- .cursor/REFACTORING_PLANS.md
- .cursor/rules/codebase-confusion.mdc
```

### Agent 4 Prompt

```text
Task: Plan 2 Wave 2A - Settings consumer migration
Goal: migrate remaining settings consumers to the canonical settings route constants.

Before editing:
- assume Wave 1B is already merged or available
- search for hardcoded /dashboard/settings and /settings strings

Own only:
- settings pages and settings-adjacent navigation consumers outside the core route owner files

Deliverables:
- replace remaining hardcoded settings URLs with SETTINGS_ROUTES
- report any pages/routes still missing from the canonical map

Rules:
- do not re-edit routes.tsx unless absolutely necessary and coordinated
```

### Agent 5 Prompt

```text
Task: Plan 2 Wave 2B - Company ID migration batch
Goal: migrate ad hoc companyId logic to useCompanyId across a feature batch.

Before editing:
- assume Wave 1C is already merged or available
- search for activeCompany?.id, user?.company?.id, and useMemo companyId patterns

Suggested ownership batch:
- CampaignList
- Watchlist
- Analytics
- a small adjacent set of pages with the same pattern

Deliverables:
- replace duplicated company ID selection logic with useCompanyId
- preserve API behavior
- keep changes localized to the owned feature batch

Rules:
- do not touch settings files
- do not change API shapes
- report any ambiguous business rules discovered
```

### Agent 6 Prompt

```text
Task: Plan 2 Wave 2C - Persona configuration typing batch
Goal: remove high-risk any usage in persona/configuration components.

Own only:
- src/features/pages/Dashboard/Configuration/**

Deliverables:
- typed props and handlers in PersonaManagement, PersonaEditModal, TrackListPersonaModal, and related components
- replace any with concrete types or safe unknown-plus-narrowing patterns

Rules:
- do not touch shared global model files unless necessary and low-risk
- preserve behavior
- no component decomposition yet
```

### Agent 7 Prompt

```text
Task: Plan 2 Wave 2D - Play/filter typing batch
Goal: clean up play/filter typing and overloaded ID usage at the feature level.

Own only:
- src/app/components/PlayFilter/**
- play-related consumers outside persona/configuration that still use overloaded selectedPlayId semantics

Deliverables:
- adopt canonical PlayInstanceId or CompanyPlay terminology where needed
- remove local any usage and ambiguous variable names where safe
- keep runtime behavior unchanged

Rules:
- do not re-own the leads slice if Wave 1A already touched it
- coordinate if shared exports need changes
```

### Agent 8 Prompt

```text
Task: Plan 2 Wave 3A - CampaignCreationDialog decomposition
Goal: split the campaign creation wizard after contracts and migrations have stabilized.

Own only:
- src/features/pages/Dashboard/OutreachBot/components/CampaignCreationDialog/**

Deliverables:
- orchestrator-only index.tsx
- extracted steps, constants, and wizard types
- no behavior changes
```

### Agent 9 Prompt

```text
Task: Plan 2 Wave 3B - PlayConfigSidebar decomposition
Goal: split PlayConfigSidebar into focused modules after naming and ID semantics are stable.

Own only:
- src/app/components/PlayConfigSidebar/**

Deliverables:
- shell component
- extracted state hook
- reuse or refine existing leaf components
- no behavior changes
```

### Agent 10 Prompt

```text
Task: Plan 2 Wave 3C - Unibox decomposition
Goal: split Unibox into a page shell plus focused data/filter/table modules.

Own only:
- src/features/pages/Dashboard/Unibox/**

Deliverables:
- smaller index.tsx
- extracted hooks/components
- preserved behavior
```

### Agent 11 Prompt

```text
Task: Plan 2 Wave 3D - Optional extra monolith cleanup
Goal: tackle one additional oversized file after the core burst is stable.

Choose one ownership target only:
- src/features/pages/Dashboard/OutreachBot/components/SequenceEditor/index.tsx
- src/features/pages/Dashboard/QualifiedLead/index.tsx

Deliverables:
- propose and implement a safe decomposition boundary
- preserve exact behavior
- avoid broad feature redesign
```

## Plan 3: Maximum-Parallel Swarm

### Integration Owner Prompt

```text
Task: Plan 3 Integration Owner
Goal: coordinate the swarm, guard hot files, and handle integration risks.

Responsibilities:
- own merge-sensitive shared files
- review every swarm branch for contract drift
- stop agents from overlapping on routes.tsx, leads.ts, base.ts, and shared type barrels
- maintain a short migration ledger of what has landed and what is blocked

Core files you may own:
- src/app/routes.tsx
- src/app/store/slices/leads.ts
- src/app/types/model/base.ts
- src/app/types/model/plays.ts
- shared export files if needed

Deliverables:
- conflict resolution guidance
- merged contract decisions
- final integration checklist for all swarm outputs
```

### Agent A Prompt

```text
Task: Plan 3 Agent A - Play ID aliases and docs
Goal: own the foundational play ID type work.

Own only:
- src/app/types/model/plays.ts
- directly related export files if coordinated with the integration owner

Deliverables:
- PlayInstanceId and CompanyPlayId aliases
- clear JSDoc semantics
```

### Agent B Prompt

```text
Task: Plan 3 Agent B - Leads slice semantics
Goal: align leads filtering state with selectedPlayInstanceId semantics.

Own only:
- src/app/store/slices/leads.ts

Deliverables:
- safe alias or replacement for selectedPlayId
- preserved reducer behavior
- migration notes for callsites

Rules:
- coordinate with the integration owner before touching shared exports
```

### Agent C Prompt

```text
Task: Plan 3 Agent C - Settings route constants and route cleanup
Goal: own canonical settings route constants and route dedupe.

Own only:
- src/utils/constants/settings-routes.ts
- src/app/routes.tsx if explicitly delegated by the integration owner
- src/features/pages/Settings/Overview/index.tsx
- src/features/layouts/SettingsLayout/index.tsx

Deliverables:
- canonical settings route constants
- duplicate route cleanup
- settings nav and overview alignment
```

### Agent D Prompt

```text
Task: Plan 3 Agent D - Settings consumer sweep
Goal: update remaining settings-related consumers to the canonical route constants.

Own only:
- settings-adjacent consumers not owned by Agent C

Deliverables:
- hardcoded settings path cleanup
- report leftover settings route drift
```

### Agent E Prompt

```text
Task: Plan 3 Agent E - useCompanyId foundation and first migrations
Goal: build the hook and migrate an initial high-value batch.

Own only:
- src/app/hooks/use-company-id.ts
- a coordinated set of first consumers

Deliverables:
- stable useCompanyId hook
- first migration batch
- remaining migration map
```

### Agent F Prompt

```text
Task: Plan 3 Agent F - Persona typing cleanup
Goal: remove high-risk any usage in persona/configuration surfaces.

Own only:
- src/features/pages/Dashboard/Configuration/**

Deliverables:
- typed props, handlers, and domain values
- no behavior changes
```

### Agent G Prompt

```text
Task: Plan 3 Agent G - Play/filter typing cleanup
Goal: remove play/filter typing ambiguity and align local semantics with the canonical play contract.

Own only:
- src/app/components/PlayFilter/**
- any explicitly assigned play-related consumers outside configuration

Deliverables:
- local type cleanup
- canonical naming alignment
```

### Agent H Prompt

```text
Task: Plan 3 Agent H - CampaignCreationDialog split
Goal: decompose the campaign creation wizard without changing behavior.

Own only:
- src/features/pages/Dashboard/OutreachBot/components/CampaignCreationDialog/**

Deliverables:
- extracted steps/constants/types
- smaller orchestrator file
```

### Agent I Prompt

```text
Task: Plan 3 Agent I - PlayConfigSidebar split
Goal: decompose the play config sidebar and extract state handling.

Own only:
- src/app/components/PlayConfigSidebar/**

Deliverables:
- extracted state hook
- shell component focused on composition
```

### Agent J Prompt

```text
Task: Plan 3 Agent J - Unibox split
Goal: decompose Unibox into clear modules for data, filters, and rendering.

Own only:
- src/features/pages/Dashboard/Unibox/**

Deliverables:
- smaller page shell
- extracted hook/component structure
```

### Agent K Prompt

```text
Task: Plan 3 Agent K - Optional monolith cleanup
Goal: tackle one additional oversized file after checking with the integration owner.

Choose one only:
- src/features/pages/Dashboard/OutreachBot/components/SequenceEditor/index.tsx
- src/features/pages/Dashboard/QualifiedLead/index.tsx

Deliverables:
- safe decomposition
- preserved behavior
```

## Plan 4: Long-Lived Ownership Lanes

### Core Contracts Lane Prompt

```text
Task: Plan 4 Core Contracts Lane
Goal: own shared types, slice semantics, and cross-feature hooks so other agents can build on stable contracts.

Owned paths:
- src/app/types/**
- src/app/store/slices/** where cross-feature semantics live
- src/app/hooks/** for shared domain hooks like useCompanyId

Primary goals:
- canonical ID semantics
- shared type hygiene
- single-source-of-truth cross-feature abstractions

Rules:
- prioritize stability over breadth
- avoid feature-specific UI changes unless needed for contract adoption
```

### Settings and Navigation Lane Prompt

```text
Task: Plan 4 Settings and Navigation Lane
Goal: own route consistency and settings navigation correctness.

Owned paths:
- src/app/routes.tsx
- src/features/layouts/SettingsLayout/**
- src/features/pages/Settings/**
- src/utils/constants/settings-routes.ts

Primary goals:
- canonical settings routes
- no duplicate route definitions
- sidebar and overview alignment
```

### Persona and Configuration Lane Prompt

```text
Task: Plan 4 Persona and Configuration Lane
Goal: own persona, watchlist, and configuration typing and UI cleanup.

Owned paths:
- src/features/pages/Dashboard/Configuration/**

Primary goals:
- remove high-risk any usage
- keep domain semantics clear
- split monolithic config components when needed
```

### Outreach and Wizard Lane Prompt

```text
Task: Plan 4 Outreach and Wizard Lane
Goal: own large outreach-related editors and wizard decomposition.

Owned paths:
- src/features/pages/Dashboard/OutreachBot/**

Primary goals:
- split CampaignCreationDialog and related oversized outreach surfaces
- preserve flow behavior
- improve local type clarity
```

### Messaging and Unibox Lane Prompt

```text
Task: Plan 4 Messaging and Unibox Lane
Goal: own Unibox decomposition and messaging feature cleanup.

Owned paths:
- src/features/pages/Dashboard/Unibox/**

Primary goals:
- separate page shell, data hooks, and filter/table UI
- reduce monolith size
- preserve behavior
```

### Analytics and Qualified Lead Lane Prompt

```text
Task: Plan 4 Analytics and Qualified Lead Lane
Goal: own analytics and qualified-lead cleanup with a focus on oversized files and weak typing.

Owned paths:
- src/features/pages/Dashboard/Analytics/**
- src/features/pages/Dashboard/QualifiedLead/**

Primary goals:
- reduce file complexity
- remove weak typing where practical
- avoid cross-lane edits to shared contracts unless escalated to the Core Contracts Lane
```

## Recommended Launch Order

- For Plan 1: launch Agents 1-2, then 3-4, then 5-7.
- For Plan 2: launch Agents 1-3, wait for review/merge, then 4-7, then 8-11.
- For Plan 3: launch no more than 4 at a time even though the swarm has more prompts.
- For Plan 4: keep lanes persistent and assign new work by owned path, escalating shared-contract changes to the Core Contracts Lane.

