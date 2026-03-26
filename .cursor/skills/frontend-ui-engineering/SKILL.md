---
name: frontend-ui-engineering
description: Build or modify user-facing interfaces — components, pages, layouts, forms, modals. Covers architecture (container/presentation), state, loading/error/empty states, accessibility, and performance. Complements react-component and component-creation rules; uses SCSS Modules. Use when working on UI, frontend, or dashboard features.
---

# Frontend UI Engineering

Architecture, structure, state, and performance for production UI. For **component patterns and visual design**, use **ui-design-brain**. For **SCSS structure and className**, follow **component-creation.mdc**. For **state and useEffect**, follow **react-component.mdc**.

**Project:** Recepto (LiveIntent Panel) — React 18 + TypeScript + Vite. See **AGENTS.md** for commands. Product context: **product-context.mdc**. Codebase confusion: **codebase-confusion.mdc**.

---

## Quick Start

Before building UI:

1. **New component?** Use codebase_search or list_dir to check `src/app/components/` for existing similar components. Only create when none fits (per component-creation.mdc).
2. **Data-fetching component?** Use container/presentation split; RTK Query per component-api-integration.mdc.
3. **Confused about product/naming?** Read product-context.mdc or codebase-confusion.mdc.

---

## Container vs Presentation

Separate data from rendering. Container fetches; presentation renders.

```tsx
// Container: data, loading, error
function TaskListContainer() {
  const { data: tasks, isLoading, error } = useGetTasksQuery();
  if (isLoading) return <TaskListSkeleton />;
  if (error) return <ErrorState message="Failed to load" retry={refetch} />;
  if (!tasks?.length) return <EmptyState message="No tasks" />;
  return <TaskList tasks={tasks} />;
}

// Presentation: rendering only
function TaskList({ tasks }: { tasks: Task[] }) {
  return (
    <ul role="list" className={Styles.taskList}>
      {tasks.map((t) => <TaskItem key={t.id} task={t} />)}
    </ul>
  );
}
```

---

## State, Loading, Error, Empty

| State | Pattern |
|-------|---------|
| **Loading** | Skeleton screens > spinners (match layout shape). |
| **Error** | Message + retry action. Never blank screen. |
| **Empty** | Illustration + headline + CTA. Use `role="status"`. |

---

## Accessibility (WCAG 2.1 AA)

- **Keyboard:** Every interactive element focusable. Prefer `<button>` over `<div onClick>`. If div needed: `role="button"` + `tabIndex={0}` + `onKeyDown` for Enter.
- **ARIA:** `aria-label` for icon-only buttons; `label`/`htmlFor` for inputs.
- **Focus:** Trap focus in modals; return focus on close.

---

## Performance (Vite + React)

- **Waterfalls:** Use `Promise.all` for independent fetches. Avoid sequential awaits.
- **Bundle:** Dynamic imports for heavy components (`React.lazy`). Preload on hover/focus for perceived speed.
- **Re-renders:** Don't define components inside components. Use `useMemo` for expensive work; `useCallback` only when passing to memoized children. Derive state during render, not in `useEffect`.
- **Imports:** Import directly; avoid barrel files. Load analytics/logging after hydration.

---

## Avoid AI Aesthetic

| Avoid | Use instead |
|-------|-------------|
| Purple/indigo gradients | `theme.$Recepto-*` palette |
| Excessive gradients | Flat or subtle from design system |
| Oversized padding | 8 px grid (8, 16, 24, 32 px) |
| Shadow-heavy | Subtle or none unless specified |

---

## Before Finalizing

- [ ] Component renders without console errors
- [ ] All interactive elements keyboard accessible
- [ ] Loading, error, empty states handled
- [ ] Follows design system (spacing, colors, typography)
- [ ] SCSS: component-creation.mdc. State: react-component.mdc
