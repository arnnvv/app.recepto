# Refactoring Plans – Agent-Parallel Execution

This document defines **2–3 master plans** that can spawn multiple agents working in parallel. Each plan is self-contained, has clear deliverables, and minimizes merge conflicts. Plans can run in parallel except where noted.

---

## Conventions (Apply Across All Plans)

### Naming Convention

| Concept | Preferred Name | Type Alias | Notes |
|---------|----------------|------------|-------|
| Play config sidebar (the modal/drawer) | `PlayConfigSidebar` | — | Folder + component + export all match |
| A play template (from catalog) | `PlayTemplate` or `Play` | — | Has `instances` |
| A company-specific play instance | `PlayInstance` | `PlayInstanceId = string` | The activated variant; `instance.id` |
| Company play (parent of instances) | `CompanyPlay` | `CompanyPlayId = string` | `PlayConfiguration.id` |
| Selected instance for filtering | `selectedPlayInstanceId` | — | Replaces `selectedPlayId` in leads slice |
| Persona filter parameter | `PersonaFilterParameter` | — | `{ key: string; value: unknown }` |

### ID Semantics (Canonical)

| ID | Meaning | Used In |
|----|---------|---------|
| `playInstanceId` | `PlayInstance.id` – the activated instance | PlayFilter, leads filter, QualifiedLead |
| `companyPlayId` | `PlayConfiguration.id` – company’s play config | Play config modal, API calls |
| `playTemplateId` | Template/catalog play ID (if backend has it) | Play Library, catalog |
| `companyId` | Active company for API calls | All API hooks |

### Route Structure (Canonical)

- **Dashboard:** `/dashboard`, `/dashboard/crm`, `/dashboard/outreach-bot`, etc.
- **Settings:** `/settings`, `/settings/sources`, `/settings/personal`, etc. (no `dashboard` prefix)
- **Configure:** `/dashboard/configure`, `/dashboard/configure/personas`, `/dashboard/configure/watchlist` (sub-routes)

---

## Plan A: Types, IDs & Naming (Foundation)

**Goal:** Single source of truth for types and ID semantics. No behavioral changes.

**Dependencies:** None. **Can run first.**

**Agents:** 1–2 (can split types vs. naming)

### A1. Add Type Aliases & Document ID Semantics

**File:** `src/app/types/model/plays.ts` (or new `src/app/types/play-ids.ts`)

```ts
/** ID of a PlayInstance – the activated play variant. Used in leads filter, PlayFilter. */
export type PlayInstanceId = string;

/** ID of a CompanyPlay (PlayConfiguration). Used in config modal, API. */
export type CompanyPlayId = string;
```

- Add JSDoc to `PlayInstance`, `PlayConfiguration` explaining when to use which ID.
- Export from `@app/types` or `@app/types/model/plays`.

**Deliverable:** New file or updated `plays.ts` with aliases and docs.

---

### A2. Rename PlayFocusedModal → PlayConfigSidebar

**Steps:**
1. Rename folder: `src/app/components/PlayFocusedModal/` → `src/app/components/PlayConfigSidebar/`
2. Rename default export: keep `PlayConfigSidebar` (already correct).
3. Update all imports: `@components/PlayFocusedModal` → `@components/PlayConfigSidebar`.
4. Update path alias in `tsconfig` / `vite.config` if `PlayFocusedModal` is used as a literal.

**Files to update (imports):**
- `PersonaManagement/index.tsx`
- `Campaign/index.tsx`
- `QualifiedLead/index.tsx`
- `PlayLibraryModal/index.tsx`

**Deliverable:** Folder and imports aligned; no references to `PlayFocusedModal`.

---

### A3. Introduce `selectedPlayInstanceId` in Leads Slice (Optional)

**File:** `src/app/store/slices/leads.ts`

- Add `selectedPlayInstanceId` as alias or replacement for `selectedPlayId` in `LeadsFilter`.
- Keep `setSelectedPlayId` for backward compatibility but add `setSelectedPlayInstanceId` that does the same.
- Add JSDoc: "This is the PlayInstance ID, not the CompanyPlay ID."

**Deliverable:** Slice semantics documented; callers can migrate in Plan B.

---

### A4. Add Play Filter Semantics Doc

**File:** `src/app/components/PlayFilter/index.tsx` (top of file)

```ts
/**
 * Play Filter semantics:
 * - In all views (SCOUT, MANUAL, IN_QUEUE), items are PlayInstances.
 * - play.id and selectedPlayId refer to PlayInstance.id.
 * - Do not confuse with CompanyPlay.id (PlayConfiguration.id).
 */
```

**Deliverable:** Inline doc in PlayFilter.

---

## Plan B: Routes & Settings (Isolated)

**Goal:** Fix routes, settings paths, and single source of truth for settings.

**Dependencies:** None. **Can run in parallel with Plan A.**

**Agents:** 1–2

### B1. Create `SETTINGS_ROUTES` Constant

**File:** `src/utils/constants/settings-routes.ts` (new)

```ts
export const SETTINGS_ROUTES = {
  SOURCES: "/settings/sources",
  PERSONAL: "/settings/personal",
  NOTIFICATIONS: "/settings/notifications",
  BILLING: "/settings/billing",
  EMAIL_ACCOUNTS: "/settings/email-accounts",
  LINKEDIN_ACCOUNTS: "/settings/linkedin-accounts",
  OUTREACH_ACCOUNTS: "/settings/outreach-accounts",
  TEMPLATE_CONFIG: "/settings/template-config",
  TEAM: "/settings/team",
  HUBSPOT: "/settings/hubspot",
  USAGE: "/settings/usage",
  BLACKLIST: "/settings/blacklist",
} as const;
```

**Deliverable:** Single constant used by SettingsLayout, SettingsOverview, and any navigation.

---

### B2. Fix Routes

**File:** `src/app/routes.tsx`

- Remove duplicate `watchlist` route (line ~269–271). Keep only `/dashboard/watchlist` (line ~215).
- Ensure `/dashboard/configure/watchlist` remains for `WatchlistConfigPage`.

**Deliverable:** One canonical `/dashboard/watchlist`; no duplicate.

---

### B3. Fix SettingsOverview Paths

**File:** `src/features/pages/Settings/Overview/index.tsx`

- Replace hardcoded paths with `SETTINGS_ROUTES`:
  - `/dashboard/settings/personal` → `SETTINGS_ROUTES.PERSONAL`
  - `/dashboard/settings/notifications` → `SETTINGS_ROUTES.NOTIFICATIONS`
  - `/dashboard/settings/sources` → `SETTINGS_ROUTES.SOURCES`
  - `/dashboard/settings/billing` → `SETTINGS_ROUTES.BILLING`

**Deliverable:** Overview cards navigate correctly.

---

### B4. Add Missing Settings Nav Items

**File:** `src/features/layouts/SettingsLayout/index.tsx`

- Replace hardcoded `settingsNavItems` with data derived from `SETTINGS_ROUTES`.
- Add: `email-accounts`, `linkedin-accounts`, `hubspot` if missing.
- Order and grouping as needed.

**Deliverable:** All settings pages reachable from sidebar.

---

## Plan C: Hooks, Types & Component Decomposition

**Goal:** `useCompanyId` hook, reduce `any`, and split large components.

**Dependencies:** Plan A is helpful but not required. **Can run after or in parallel with A.**

**Agents:** 3–5 (one per sub-plan)

### C1. Create `useCompanyId` Hook

**File:** `src/app/hooks/use-company-id.ts` (new)

```ts
/**
 * Returns the effective company ID for API calls.
 * For superadmin: active company. For others: user's company.
 */
export function useCompanyId(): string | null {
  const activeCompany = useAppSelector(selectActiveCompany);
  const { data: user } = useFetchUserQuery();
  return useMemo(() => {
    if (user?.company?.id) {
      if (!activeCompany) return user.company.id;
      if (activeCompany.id === user.company.id) return user.company.id;
      return activeCompany.id;
    }
    return activeCompany?.id ?? null;
  }, [user?.company?.id, activeCompany]);
}
```

**Migrate (one agent per file or batch):**
- CampaignList
- Watchlist
- Analytics
- OutreachBot
- CampaignCreationDialog
- Unibox
- Any other page using `companyId` useMemo or `activeCompany?.id`

**Deliverable:** Hook + migrations; no ad-hoc company ID logic.

---

### C2. Replace `any` in Key Files (Incremental)

**Priority:** PersonaManagement, PlayFilter, PersonaEditModal, TrackListPersonaModal.

- Define `PlayConfiguration` or `CompanyPlay` type instead of `any[]`.
- Use `PlayInstance` or `PlayInstanceId` instead of `play: any`.
- Use `PersonaFilterParameter` or `Record<string, unknown>` instead of `value: any`.

**Deliverable:** Each file updated; no new `any` in these files.

---

### C3. Split CampaignCreationDialog

**File:** `src/features/pages/Dashboard/OutreachBot/components/CampaignCreationDialog/`

**Structure:**
```
CampaignCreationDialog/
├── index.tsx              # Orchestrator, step state, ~200 lines
├── steps/
│   ├── SelectPlaysStep.tsx
│   ├── SelectSequenceStep.tsx
│   ├── RequiredInputsStep.tsx
│   ├── LeadTimelineStep.tsx
│   ├── SelectOutreachProfileStep.tsx
│   └── SequenceReviewStep.tsx
├── constants.ts           # STEP_KEYS, SIDEBAR_STEPS, COPILOT_TIP_BY_STEP
└── types.ts               # Wizard state, step props
```

**Deliverable:** One step per file; main file orchestrates only.

---

### C4. Split PlayConfigSidebar (ex-PlayFocusedModal)

**File:** `src/app/components/PlayConfigSidebar/` (after Plan A2)

**Structure:**
```
PlayConfigSidebar/
├── index.tsx              # Main shell, tab state, ~300 lines
├── components/
│   ├── PlayStrategySection.tsx   (already exists)
│   ├── ConfigurationStep.tsx     (already exists)
│   ├── TargetMarketStep.tsx      (already exists)
│   ├── DataPipelineStep.tsx       (already exists)
│   ├── PlayConfigFooter.tsx      (already exists)
│   └── ...
├── hooks/
│   └── usePlayConfigState.ts     # Extract useState, handlers
└── types.ts
```

**Deliverable:** State extracted to hook; main file focused on layout and composition.

---

### C5. Split Unibox

**File:** `src/features/pages/Dashboard/Unibox/`

**Structure:**
```
Unibox/
├── index.tsx              # Page shell, filters, ~200 lines
├── components/
│   ├── UniboxTable.tsx
│   ├── UniboxFilters.tsx
│   ├── UniboxSearchBar.tsx (already exists)
│   └── ...
├── hooks/
│   ├── useUniboxData.ts
│   └── useUniboxFilters.ts
└── types.ts
```

**Deliverable:** Table, filters, and data logic in separate modules.

---

## Execution Order (Recommended)

| Phase | Plans | Parallel? |
|-------|-------|-----------|
| 1 | Plan A (all), Plan B (all) | Yes |
| 2 | Plan C1 (useCompanyId), C2 (any removal) | Yes |
| 3 | Plan C3, C4, C5 (component splits) | Yes, each agent one component |

---

## Backend Notes (Do Not Change – For Reference)

These are backend improvements that would simplify the frontend. Do not implement in this repo.

1. **Persona `mode` field:** Expose `mode: "watchlist_person" | "watchlist_org" | ...` instead of inferring from `key`. Frontend has TODOs waiting for this.
2. **Campaign update from enriched details:** API to support updating campaign/lead from enrichment flow. Frontend has TODOs in leads slice and `leads.ts`.

3. **Play instance vs company play in responses:** Clarify in API responses whether `id` is instance or company play. Would reduce frontend confusion.

4. **Metadata typing:** Replace `metadata: unknown` / `metadata: any` with typed schemas per endpoint. Frontend would then type correctly.

5. **User initials / owner:** Tasks API could return `owner_initials` or `owner` so frontend doesn’t need a TODO for "Get from API".

6. **Unified company context:** If backend could return `effective_company_id` in user/company response for superadmin, frontend could simplify `useCompanyId` logic.

---

## Agent Checklist Template

When spawning an agent for a sub-plan:

```
Task: [e.g. A2. Rename PlayFocusedModal → PlayConfigSidebar]
Plan: Plan A
Files to modify: [list]
Deliverables: [list]
Do not: [e.g. change behavior, add new features]
Reference: .cursor/REFACTORING_PLANS.md, .cursor/rules/codebase-confusion.mdc
```
