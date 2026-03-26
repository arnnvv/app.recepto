---
name: preview_stream_integration
overview: Integrate API `preview/stream` using an SSE client instead of dummy data, and render the sequence preview cards dynamically as events come in. We will use the existing fetchEventSource library.
todos:
  - id: sse-types
    content: Define types for the SSE preview stream payload.
    status: pending
  - id: sse-hook
    content: Create a custom hook or function to initiate fetchEventSource with POST method and bearer token.
    status: pending
  - id: dialog-integration
    content: Update `CampaignCreationDialog` to trigger the stream on step enter and update `generatedTemplates` state incrementally.
    status: pending
  - id: lead-preview
    content: Extract the persona and intent from the stream to populate the Sample Lead preview dynamically.
    status: pending
  - id: loading-state
    content: Handle the 'loading' / 'in-progress' state for cards yet to be generated.
    status: pending
isProject: false
---

# Plan for Integrating SSE Sequence Preview

## Goal

Replace dummy data generation with a live streaming call to `/v2/outreach/drip/{drip_id}/preview/stream`. Listen for SSE events containing generated nodes, parse the response, and populate the `uniqueCards` structure dynamically. Display a skeleton loading view initially and for subsequent nodes.

## Steps

1. **Update API endpoint (`outreach.ts`)**
  - Create a new endpoint `startDripPreviewStream(drip_id: string, play_id: string)`. We can either define a `fetchEventSource` wrapper within the component, or create an API hook if it makes sense (but since it's an SSE event stream, typically a custom hook using `fetchEventSource` directly in the component is easier to manage).
2. **Add Custom Hook in `CampaignCreationDialog**`
  - Instead of immediately showing dummy cards, when the user enters the `required_inputs` step, dispatch a POST to start the SSE connection:
   `fetchEventSource(".../preview/stream", ...)`
  - Set up event listeners in `onmessage`:
    - Filter for `event.event === "drip_preview"`.
    - Parse `event.data`.
    - Expect a payload matching:
      ```json
      {
        "type": "node_done",
        "payload": {
            "node_id": "...",
            "template_id": "...",
            "template_response": [...],
            "variable_values": [...],
            "template_structure": [...],
            "template_response_mapping": [...]
        }
      }
      ```
    - Add the parsed node to a local state array (`generatedTemplates`).
3. **Handle Lead Data**
  - Wait for the first SSE event or an initial response payload to grab the `intent` and `persona` object and update the `dummyLead` (or `sampleLead`) state.
4. **Update `MessagingReviewStep` Component**
  - Maintain the existing design (full height card, scrollable content).
  - As new `generatedTemplates` arrive from the SSE stream, compute `uniqueCards` on the fly.
  - Adjust loading logic: show loading skeletons if expected nodes > received nodes (if `total_nodes` is known) or keep an indicator spinner until the connection closes.
5. **Completion condition**
  - Track total nodes (if the initial payload provides it) or rely on `onclose` of the SSE stream to finalize the loading state and hide any skeleton/spinners.

## Key Files

- `src/features/pages/Dashboard/OutreachBot/Components/CampaignCreationDialog/index.tsx`
- `src/app/services/api/backend/outreach.ts` (to add any shared types)
- `src/app/services/sse/tools/sse-state.ts` (optional reference, but local fetchEventSource might be preferred due to custom POST params)

