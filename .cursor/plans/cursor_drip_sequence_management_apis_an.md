# Drip sequence management APIs and userflows
_Exported on 3/6/2026 at 14:35:54 GMT+5:30 from Cursor (2.4.23)_

---

**User**

Explain me all the apis being used in all the userflows related to drip/sequence/template  creation/editing ... list all the userflows in brief and the api calls going when and where in very simple words. 

---

**Cursor**


Exploring the codebase for APIs used in drip/sequence/template creation and editing workflows.



Here’s a concise breakdown of the userflows and API usage for drip/sequence/template creation and editing.

---

## Drip / Sequence / Template – Userflows & API calls

### 1. **View sequence / select sequence**

**What happens:** User opens Outreach Bot, Play Detail, or Campaign Creation Dialog and sees a list of sequences, which play has which sequence, and the current sequence flow.

**API calls:**

| API | Method | URL | When it runs |
|-----|--------|-----|--------------|
| `fetchTemplateDrip` | GET | `GET /v1/outreach/drips?company={id}` | When Sequence Editor, Campaign Creation Dialog, Outreach Bot index, or Lead Sidebar Sequence Steps load |
| `getPlayTemplateDripMappings` | GET | `GET /v1/play-drip-mappings?company={id}` | Same screens – fetches which play is mapped to which drip |

---

### 2. **Create new sequence (from scratch)**

**What happens:** User picks “Create new template” or “Use a template” and builds a sequence (add/remove nodes, conditions, delays).

**API calls:**

| API | Method | URL | When it runs |
|-----|--------|-----|--------------|
| `fetchDripTemplate` | GET | `GET /v1/outreach/templates?company={id}` | On Sequence Editor, template selector, step config drawer – list of message templates (email, LinkedIn, etc.) to attach to nodes |
| `createDrip` | POST | `POST /v1/outreach/drips?company={id}` | When user clicks **Save** and the sequence is new – creates the drip with nodes and edges |
| `assignPlayTemplateDrip` | POST | `POST /v1/play-drip-mappings?company={id}` | Right after `createDrip` – assigns the new drip to the play |

---

### 3. **Edit existing sequence**

**What happens:** User edits an already assigned sequence (change steps, delays, templates, conditions).

**API calls:**

| API | Method | URL | When it runs |
|-----|--------|-----|--------------|
| `updateDrip` | PUT | `PUT /v1/outreach/drips/{drip_id}?company={id}` | When user clicks **Save** (Sequence Editor or template drawer) – updates nodes, edges, template config |
| `assignPlayTemplateDrip` | POST | `POST /v1/play-drip-mappings` | Sometimes after `updateDrip` if the play–drip link needs refreshing |

---

### 4. **Select / change template on a node**

**What happens:** User clicks a node (email, LinkedIn, etc.) and picks or changes the template for that step.

**API calls:**

| API | Method | URL | When it runs |
|-----|--------|-----|--------------|
| `fetchDripTemplate` | GET | `GET /v1/outreach/templates?company={id}` | When template picker drawer opens – loads available templates |
| `previewDripNode` | POST | `POST /v1/outreach/drip/node/preview?company={id}` | When user clicks **Generate** in the template drawer – generates preview using template + variables |

---

### 5. **Create static template (email / LinkedIn)**

**What happens:** User creates a new static message template (subject, body, variables) for use in sequences.

**API calls:**

| API | Method | URL | When it runs |
|-----|--------|-----|--------------|
| `createDripTemplate` | POST | `POST /v1/outreach/templates?company={id}` | When user completes and submits the “Create static template” modal |

---

### 6. **Launch campaign (assign sequence to play)**

**What happens:** User selects a sequence and clicks **Launch** in the Campaign Creation Dialog.

**API calls:**

| API | Method | URL | When it runs |
|-----|--------|-----|--------------|
| `createDrip` | POST | `POST /v1/outreach/drips` | If the chosen sequence is only local (unsaved) – first saves it, then assigns |
| `assignPlayTemplateDrip` | POST | `POST /v1/play-drip-mappings` | After sequence is saved – links the drip to the play(s) |

---

### 7. **Remove sequence from campaign**

**What happens:** User removes the sequence from a play/campaign.

**API calls:**

| API | Method | URL | When it runs |
|-----|--------|-----|--------------|
| `deletePlayTemplateDrip` | DELETE | `DELETE /v1/play-drip-mappings` | When user confirms removal in the Campaign Creation Dialog |

---

### 8. **Copy sequence from another play**

**What happens:** User chooses “Copy from play” and selects a play that already has a sequence.

**API calls:**

| API | Method | URL | When it runs |
|-----|--------|-----|--------------|
| `createDrip` | POST | `POST /v1/outreach/drips` | When user continues after choosing a play – creates a copy of that play’s drip |
| (then) `assignPlayTemplateDrip` | POST | `POST /v1/play-drip-mappings` | When launching – assigns the cloned drip to the target play |

---

### 9. **Pause / resume campaign**

**What happens:** User clicks Pause or Resume on an active sequence.

**API calls:**

| API | Method | URL | When it runs |
|-----|--------|-----|--------------|
| `updateCampaignStatus` | PATCH | `PATCH /v1/campaign-status` | When user confirms Pause or Resume |

---

### 10. **Assign outreach profiles (sender accounts)**

**What happens:** In campaign setup, user selects which sender profiles to use for the campaign.

**API calls:**

| API | Method | URL | When it runs |
|-----|--------|-----|--------------|
| `fetchOutreachConfigs` | GET | (outreach-config API) | Loads available sender profiles |
| `fetchOutreachConfigAssignToPlay` | GET | (outreach-config API) | Loads profiles already assigned to the play |
| `updatePlayOutreachConfigAssignments` | PUT | `PUT /v1/play-outreach-config-assignments` | When user proceeds after selecting profiles – saves assignments |

---

## Summary table

| Purpose | APIs |
|--------|------|
| Load sequences | `fetchTemplateDrip`, `getPlayTemplateDripMappings` |
| Load templates for nodes | `fetchDripTemplate` |
| Create sequence | `createDrip`, `assignPlayTemplateDrip` |
| Edit sequence | `updateDrip` |
| Create static template | `createDripTemplate` |
| Preview node message | `previewDripNode` |
| Launch campaign | `createDrip` (if unsaved), `assignPlayTemplateDrip` |
| Remove sequence | `deletePlayTemplateDrip` |
| Pause / resume | `updateCampaignStatus` |

`fetchDripPreview` (`GET /v1/outreach/drip/{drip_id}/preview`) is defined in the outreach API but is not referenced in the current components; it looks meant for full-sequence preview (e.g. for a review step).

