# Backend Requirements: Play Color Scheme (ID-based)

The frontend now uses **play id** or **play instance id** (instead of play title) for generating consistent play colors. This keeps colors stable when play titles change.

The following API responses need additional fields for full support:

---

## 1. Campaign Account Search (`/v1/campaign/.../search` or equivalent)

**Current:** Returns `campaign_name` (string)

**Required:** Add `campaign_id` (string) — the campaign ID (1:1 with play instance)

```json
{
  "campaign_name": "Outreach Play",
  "campaign_id": "uuid-of-campaign-or-play-instance",
  ...
}
```

**Why:** Campaigns are 1:1 with plays. Search results show campaign/play badges; we need the ID for stable colors.

---

## 2. Manual Tasks API (`GET /v1/campaign/manual-tasks`)

**Current:** Returns `play: { company: string; priority: ... }` — `company` is the play name

**Required:** Add `play.id` (string) — the play instance ID

```json
{
  "id": "task-uuid",
  "play": {
    "company": "Outreach Play Name",
    "id": "play-instance-uuid",
    "priority": "medium"
  },
  ...
}
```

**Why:** Tasks are associated with plays. We display play colors in the Tasks table and TasksSidebar; parsing the play name from the task string is fragile. The play instance ID ensures stable colors.

---

## 3. Lead Tags / Intent Tags (when type is "other" and play-related)

**Context:** `QualifiedLeadTag` and `LeadTag` with `type="other"` can display play names. When the tag content is play-related, we need `play_id` for color.

**Required:** If your intent/tag API returns play-related tags, include `play_id` (string) in the tag object so the frontend can pass it to the tag component.

**Note:** This may not apply if tags are always arbitrary strings. The frontend falls back to `content` (name) when `playId` is not provided.

---

## Summary

| API / Data Source           | Add Field        | Purpose                          |
|----------------------------|------------------|----------------------------------|
| Campaign account search    | `campaign_id`    | Play color in search results     |
| Manual tasks               | `play.id`        | Play color in Tasks table/sidebar|

---

## Already Supported (no backend change)

- **ContactsTable** — Uses `campaignConfigData.play.id` from `GET /v1/campaign/:id/config`
- **ContactList** — Uses `play.id` from Campaign type
- **BreadCrumbNav** — Uses `lead.play.id` from lead data
- **Tasks / TasksSidebar** — Will use `play.id` when backend adds it; until then falls back to parsed play name
