---
name: ui-design-brain
description: Component selection and visual design — which components to use, layout, interaction patterns, design philosophy. Use when building interfaces, pages, dashboards, forms, navigation. For architecture and performance, use frontend-ui-engineering.
license: Complete terms in LICENSE.txt
---

# UI Design Brain

**Component patterns and visual design.** Which components to use, how they look, layout, interaction rules. For **architecture** (container/presentation, state, loading/error/empty) and **performance**, use **frontend-ui-engineering**.

60+ component patterns from [component.gallery](https://component.gallery). Read [components.md](components.md) for the full reference.

## When to Use This Skill

Apply whenever the user asks to build, design, or generate:
- Web pages, landing pages, marketing sites
- SaaS dashboards, admin panels, settings pages
- Forms, data tables, navigation structures
- Modals, drawers, popovers, or overlay patterns
- Any React component (this project uses SCSS Modules, not Tailwind)

## Design Philosophy

Every generated interface should feel **modern, minimal, and production-ready** — not like a template.

### Core Principles

1. **Restraint over decoration.** Fewer elements, highly refined. White space is a feature.
2. **Typography carries hierarchy.** Pair a distinctive display font with a clean body font. Maximize weight contrast between headings and labels.
3. **One strong color moment.** Neutral palette first (warm off-whites, near-blacks, muted mid-tones). Introduce one confident accent. If it could appear on a poster or book cover, it's probably timeless.
4. **Spacing is structure.** Use an 8 px grid. Tighter gaps group related elements; generous gaps let hero content breathe.
5. **Accessibility is non-negotiable.** WCAG AA contrast minimums. Focus indicators. Semantic HTML. Keyboard navigation.
6. **No generic AI aesthetics.** Avoid: purple-on-white gradients, Inter/Roboto defaults, evenly-spaced card grids, and cookie-cutter layouts. Every interface should feel designed for its specific context.

### Quality Bar

The output should match what you'd expect from a senior product designer at a top SaaS company:
- Clean visual rhythm with intentional asymmetry
- Obvious interactive affordances (hover, focus, active states)
- Graceful edge cases (empty states, loading, error)
- Responsive without breakpoint artifacts

### Practical Heuristics

- **Reduce repeated context.** If the page title, date range, or mode is already stated once, don't restate it in nearby cards or panels unless the user needs it at that exact decision point.
- **Prefer one composed surface over many unrelated cards.** In dashboards, a single bordered overview rail often feels more premium than four generic stat cards floating independently.
- **Make controls feel intentional.** Related toggles should live in grouped shells with a visible label or clear regional structure, not as disconnected pills floating in whitespace.
- **Use chrome sparingly but consistently.** Subtle borders, muted header backgrounds, soft shadows, and compact radii create cohesion; mixing many card styles in one region weakens the system.
- **Support the number with one line of meaning.** KPIs should pair a strong value with a short footnote or supporting sentence instead of repeating the metric label in multiple ways.

## Workflow

### Step 1 — Identify Components

Read the user's request and determine which UI components are needed. Reference [components.md](components.md) to find each component by name or alias.

Common mappings:
- "navigation" → Header, Navigation, Breadcrumbs, Tabs
- "form" → Form, Text input, Select, Checkbox, Radio button, Button
- "data display" → Table, Card, List, Badge, Avatar
- "feedback" → Alert, Toast, Modal, Spinner, Progress bar, Empty state
- "input" → Text input, Textarea, Select, Combobox, Datepicker, File upload, Slider
- "overlay" → Modal, Drawer, Popover, Tooltip, Dropdown menu

### Step 2 — Apply Best Practices

For each component in the interface, follow its best practices from the reference. Key rules that apply broadly:

**Layout**
- Single-column forms — faster to scan
- Consistent vertical lanes in repeated rows (lists, tables)
- Fixed-width slots for icons and actions, even when empty
- Cards: media → title → meta → action hierarchy

**Interaction**
- Buttons: verb-first labels ("Save changes", not "Submit"), one primary per section
- Modals: always provide X, Cancel, and Escape; trap focus; return focus on close
- Toasts: auto-dismiss 4–6 s, allow manual dismiss, stack newest on top
- Toggles: immediate effect only — use checkboxes in forms that require Save

**Typography & Spacing**
- Strict heading hierarchy (h1 → h2 → h3), one h1 per page
- Minimum 44 px touch targets on mobile
- Labels above inputs (vertical forms) or beside (horizontal)
- Placeholder text as format hint, never as label replacement

**States**
- Empty states: illustration + helpful headline + primary CTA
- Loading: skeleton screens > spinners (show after 300 ms delay)
- Validation: inline on blur, not on every keystroke
- Disabled elements: visually distinct but still readable
- When a loader is unavoidable during view switching or refetching, use a soft overlay plus a small status card with a short message, not a bare spinner floating on the page

### Step 3 — Choose a Design Direction

Select the style preset that best matches the user's intent, or ask if unclear:

**Modern SaaS** (default)
- Neutral palette, one strong accent
- 8 px grid, generous white space
- Clean, professional, spacious

**Apple-level Minimal**
- Near-monochrome, warm grays
- Large type hierarchy, tight tracking on display text
- Abundant white space, micro-interactions (150–250 ms ease-out)

**Enterprise / Corporate**
- Information-dense, well-defined regions
- Compact spacing scale (4/8/12/16/24 px)
- Robust form handling, fully keyboard-navigable

**Creative / Portfolio**
- Bold, expressive, strong visual personality
- Asymmetric layouts, dramatic scale contrast
- Editorial typography, vivid accent colors

**Data Dashboard**
- Data-dense, optimised for scannability
- Consistent vertical alignment across rows
- Clear metric hierarchy: KPI → trend → detail
- Make summary regions and tables feel like the same family: shared border treatment, muted sectional headers, restrained accents, and similar spacing rhythm
- Replace generic dashboard-card grids with more intentional layouts when possible: overview rail, split summary band, or table-adjacent KPI strip
- Keep explanatory copy tight; dashboards should surface insight, not narrate the obvious

### Step 3.5 — Refine Hierarchy

Before finalizing a dashboard or analytics view, check for these issues:

- **Repeated information:** Title, date range, and active mode repeated in multiple places
- **Detached controls:** Tabs and filters look like separate widgets instead of one control system
- **Generic KPI cards:** Four equal cards with icons and labels, but no relationship to the table or chart below
- **Weak loading state:** Bare spinner with no context during a mode or cadence switch

Preferred fixes:

- Collapse repeated context into the strongest single location
- Group related controls into bordered or muted containers
- Turn stat-card grids into a cohesive summary surface when the metrics belong together
- Use a compact loading card with blur/overlay treatment for transient refetch states

### Step 4 — Generate Code

Write production-ready code following this project's **SCSS Modules** stack:

```
Stack:       React + SCSS Modules (index.tsx + index.module.scss per component)
Structure:  One component per folder; one top-level kebab-case class per SCSS file
Imports:    @use "@utilities/typography" as typography; @use "@theme" as theme;
Spacing:    8px grid; use theme tokens and consistent gaps (8, 16, 24, 32 px)
Colors:     theme.$Recepto-* variables (e.g. theme.$Recepto-Brand-500, theme.$Recepto-Grey-Light-*)
Typography: typography mixins (e.g. @include typography.Body-S(...)); use @theme for palette
Nesting:    All child styles nested under top-level class using &
className:  Declarative — compute in variable, use Styles.componentName; mergeModuleClasses for combining
States:     Implement hover, focus, active, disabled for all interactive elements
Responsive: Mobile-first; test at 375, 768, 1440 px
Accessibility: Semantic HTML, ARIA where needed, focus management
```

**SCSS file template:**

```scss
@use "@utilities/typography" as typography;
@use "@theme" as theme;

.componentName {
  display: flex;
  gap: 16px;

  &Child {
    @include typography.Body-S($font-size: 14px, $font-weight: 500);
    color: theme.$Recepto-Grey-Light-700;
  }
}
```

**JSX className pattern:**

```tsx
const rootClassName = Styles.componentName;
const childClassName = Styles.componentNameChild;
// For variants: const rootClassName = mergeModuleClasses(Styles.componentName, Styles[type]);
```

## Component Quick Reference

Below are the 15 most commonly needed components. For the full 60+ component reference with best practices, aliases, and layout examples, see [components.md](components.md).

| Component | When to use | Key rule |
|-----------|------------|----------|
| **Button** | Trigger actions | Verb-first labels; one primary per section |
| **Card** | Represent an entity | Media → title → meta → action; shadow OR border, not both |
| **Modal** | Focused attention | Trap focus; X + Cancel + Escape to close |
| **Navigation** | Page/section links | 5–7 items max; clear active state |
| **Table** | Structured data | Sticky header; right-align numbers; sortable columns |
| **Tabs** | Switch panels | 2–7 tabs; active indicator; accordion on mobile |
| **Form** | Collect input | Single column; labels above; inline validation on blur |
| **Toast** | Brief confirmation | Auto-dismiss 4–6 s; undo action for destructive ops |
| **Alert** | Important status | Semantic colors + icon; max 2 sentences |
| **Drawer** | Secondary panel | Right for detail, left for nav; 320–480 px desktop |
| **Search input** | Find content | Cmd/Ctrl+K shortcut; debounce 200–300 ms |
| **Empty state** | No data | Illustration + headline + CTA; positive framing |
| **Skeleton** | Loading placeholder | Match actual layout shape; shimmer animation |
| **Badge** | Status/metadata label | 1–2 words; pill shape for status; limited color palette |
| **Dropdown menu** | Action/nav options | 7±2 items; destructive actions last in red |

## Anti-Patterns to Avoid

Never generate these — they signal generic, low-quality UI:

- **Rainbow badges** — every status a different bright color with no semantic meaning
- **Modal inside modal** — use a page or drawer for complex flows
- **Disabled submit with no explanation** — always indicate what's missing
- **Spinner for predictable layouts** — use skeleton screens instead
- **"Click here" links** — link text must describe the destination
- **Hamburger menu on desktop** — use visible navigation when space allows
- **Auto-advancing carousels** — let users control navigation
- **Placeholder-only form fields** — always use visible labels
- **Equal-weight buttons** — establish primary/secondary/tertiary hierarchy
- **Tiny text (< 12 px)** — body text minimum 14 px, prefer 16 px

## Avoiding "AI Design Slop"

Recent trends in AI-generated and AI-assisted design often lead to a loss of brand originality and poor user experience. Strictly avoid these ubiquitous patterns:

### Visual Ubiquity & Overused Aesthetics
- **Purple Gradients:** Do not default to purple gradients as the primary visual theme. They have become so common they lose all meaning and specialness.
- **Bento Boxes:** Avoid defaulting to generic 3x2 grid layouts with simple icons and text. Strive for visual distinction.
- **Generic "Fake" Dashboards:** Avoid the hallmark AI-generated palette of classic red, yellow, green, and blue with dark icons on light backgrounds just to simulate a UI.

### Distracting Animations & "Easy" Effects
- **Lines Following the Scroll:** Do not implement SVG paths or lines that follow the user as they scroll; they distract from actual content.
- **"Dumb" Hover Effects:** Avoid non-standard movements (e.g., vertical shifts, arrows moving backward) or effects that make buttons disappear/fade. Hover states should make elements pop to indicate clickability.
- **Meteors and Particles:** Do not add shooting meteors or background particles; they often add no value to product communication.

### Poor UX & Performance Issues
- **Scroll Hijacking (Scrolljacking):** Never hijack the native browser scroll for complex animations. It makes navigation clunky and difficult.
- **Fade-in Sections:** Avoid content that fades in or out on scroll. Users scrolling quickly might miss information that hasn't appeared yet.
- **Hidden Functionality:** Never hide critical information or tools behind a hover state. Users shouldn't have to "hunt" for what the software does.
- **Repeated micro-context:** Avoid showing the same date range, mode label, or section title in the page header, panel header, and card body all at once.

### Lack of Information Hierarchy
- **Visual Hallucinations:** Avoid "weird in-between" styles or excessive font variations that clutter the information hierarchy rather than clarifying it.
- **Moving Targets:** Never create interactive elements or buttons that constantly shift or move on a timer, making them frustratingly difficult to click.
- **Detached dashboard regions:** Avoid pages where the header, KPI area, controls, and table each look like they come from different products.
