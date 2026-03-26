# SSE Sequence Preview Stream – Implementation Context

> Reference for agents working on the Campaign Creation flow. This document describes the live streaming integration for drip sequence message generation.

## Overview

The **Review Messaging** step (`required_inputs`) in `CampaignCreationDialog` uses a live SSE stream instead of dummy data. When the user enters this step, we call a GET endpoint to start generation; the backend emits `drip_preview` events on the global SSE stream. We listen for these events, accumulate generated nodes, and render messaging review cards as they arrive.

## Architecture

```
User enters required_inputs
        │
        ▼
GET /v2/outreach/drip/{drip_id}/preview/stream?play_id=...&company=...
        │
        │  Returns: { job_id, payload: { intent, persona, ... } }
        │
        ▼
Backend emits events on global SSE stream (/v1/events)
        │
        │  Event: "drip_preview"
        │  Payload: { job_id, type, payload? }
        │
        ▼
useSSE("drip_preview") receives events
        │
        ▼
Filter by job_id === dripPreviewJobId
        │
        │  type === "node_done" → append payload to generatedTemplates
        │  type === "completed" | "error" → setIsGenerating(false)
        │
        ▼
uniqueCards derived from generatedTemplates (grouped by template_id)
        │
        ▼
MessagingReviewStep renders cards or loading UI
```

## API

### Endpoint

- **Method:** GET
- **URL:** `v2/outreach/drip/{drip_id}/preview/stream?play_id={play_id}&company={companyId}`
- **Hook:** `useStartDripPreviewStreamMutation()` from `@services/api/backend`

### Initial Response (JSON)

```json
{
  "job_id": "string",
  "payload": {
    "intent": "string",
    "reason": "string",
    "company_domain": "string",
    "play_hypothesis": "string",
    "persona": {
      "first_name": "string",
      "last_name": "string",
      "photo_urls": [],
      "current_employment": {
        "designation": "string",
        "organization": { "name": "string", ... }
      }
    },
    "fast_mode": boolean
  },
  "status": "string"
}
```

### SSE Events (global stream, event name: `drip_preview`)

```json
{
  "job_id": "string",
  "type": "node_done",
  "payload": {
    "node_id": "string",
    "node_label": "string",
    "channel": "LINKEDIN" | "EMAIL" | "CALL" | "NONE",
    "step_type": "string",
    "template_id": "string",
    "template_response": [{ "key": "string", "template": "string" }],
    "variable_values": [{ "name": "string", "output": "string" }],
    "template_structure": [...],
    "template_response_mapping": [...]
  }
}
```

Other event types: `completed`, `error` (both set `isGenerating` to false).

## Key Files

| File | Purpose |
|------|---------|
| `src/app/services/api/backend/outreach.ts` | Types: `DripPreviewStreamResponse`, `DripPreviewStreamEventPayload`, `DripPreviewGeneratedTemplate`. Mutation: `startDripPreviewStream` (GET). |
| `src/features/pages/Dashboard/OutreachBot/components/CampaignCreationDialog/index.tsx` | Stream trigger, state, SSE listener, `uniqueCards` derivation, `MessagingReviewStep` props. |
| `src/app/services/sse/tools/` | `useSSE` from `@app/services/sse/tools` subscribes to `drip_preview` on the global SSE stream. |

## State (CampaignCreationDialog)

| State | Type | Purpose |
|-------|------|---------|
| `generatedTemplatesByPlayId` | `Record<string, DripPreviewGeneratedTemplate[]>` | Accumulated nodes per play from `node_done` events. |
| `dripPreviewLeadPayloadByPlayId` | `Record<string, DripPreviewStreamResponse["payload"]>` | Sample lead (persona, intent) per play. |
| `isGeneratingByPlayId` | `Record<string, boolean>` | True while generating for that play; controls loading UI. |
| `jobIdToPlayIdRef` | `useRef<Record<string, string>>` | Maps `job_id` → `playId` to route SSE events to the correct play. |
| `messagingReviewActivePlayIndex` | `number` | Which play is selected in the dropdown (0-based index into `selectedPlaysList`). |

## Derived Values

- **`expectedActionNodesCount`** – Count of ACTION nodes with `template_id` in `selectedDrip.nodes`. Used to know when all nodes are received.
- **`effectivePlayId`** – `playId` (edit mode) or first `selectedPlayIds[0]` (multi-play).
- **`uniqueCards`** – `generatedTemplates` grouped by `template_id`; each card has `{ templateId, nodes, first }`.

## Flow Details

1. **Trigger:** When `currentStep === "required_inputs"` and `selectedDrip` and `activePlayId` exist, and we don't already have data or an active job for that play.
2. **Reset:** When `selectedDrip?.id` changes, clear all per-play data and `jobIdToPlayIdRef`.
3. **Play switch:** When user selects a different play from the dropdown, `handleMessagingReviewActivePlayChange` resets `messagingReviewCardIndex` and `editedVariablesByTemplateId`, then triggers generation for the new play if needed.
4. **Completion:** `isGeneratingByPlayId[playId]` is set to false when:
   - `generatedTemplates.length >= expectedActionNodesCount` for that play, or
   - Event type is `completed` or `error`.
5. **Deduplication:** Before appending, check `prev.some(p => p.node_id === payload.node_id)`.
6. **SSE routing:** Use `jobIdToPlayIdRef.current[job_id]` to route incoming events to the correct play.

## MessagingReviewStep Props

- `isGenerating` – When true and empty, show shimmer in card area (not full-screen loading).
- `dripPreviewLeadPayload` – Used for Sample Lead (persona, intent); fallback to dummy data if null.
- `activePlayIndex` / `setActivePlayIndex` – Which play is selected; switching triggers new API call if needed.
- `isGeneratingByPlayId` – Show loading indicator per play in dropdown.
- `hasDataByPlayId` – Show checkmark for plays that have fetched messaging.
- `expectedActionNodesCount` – When 0, show "No messages to review"; otherwise always show panel.
- `expectedActionNodes` – List of ACTION nodes from drip (label, channel, step_type); shown in shimmer with count and names/channels while generating.

## Gotchas

- **Event filtering:** Route events via `jobIdToPlayIdRef`; only process if we have a mapping for that `job_id`.
- **GET vs POST:** The stream endpoint is GET, not POST.
- **SSE source:** Events come from the global SSE stream (`/v1/events`), not from the GET request itself. The GET only starts the job; events arrive via the existing SSE connection.
- **Hooks order:** All hooks in `MessagingReviewStep` must run before any conditional returns (per React rules).
- **Per-play data:** Each play has its own job, templates, and lead payload. Switching plays triggers a new API call if that play has no cached data.
- **UI:** Always show MessagingReviewPanel (Sample Lead + card area). When generating, show shimmer in card area instead of full-screen loading. Show checkmark in dropdown for plays with fetched data.
