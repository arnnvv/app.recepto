# GitHub Copilot Instructions - Component Guidelines

```yaml
applyTo: '**'
```

## Overview
Provide project context and coding guidelines that AI should follow when generating code, answering questions, or reviewing changes. Each UI component must follow these rules to ensure consistency and maintainability.

## Component Folder Structure
Each component must be organized as follows:

- **Component folder**: Use PascalCase naming (e.g., `LeadLink`)
- **Required files**:
  - `index.tsx` - Component logic and JSX
  - `index.module.scss` - Component styles

```
LeadLink/
├── index.tsx
└── index.module.scss
```

## SCSS Module Guidelines

### File Requirements
- **Always use modular SCSS** (`index.module.scss`)
- **No global styles** or styled-components allowed

### SCSS Structure
1. **Top-level class**: Use kebab-case naming matching the component name
   ```scss
   .lead-link {
     // Component styles here
   }
   ```

2. **Required imports**:
   ```scss
   @use "@utilities/typography" as typography;
   @use "@theme" as theme;
   ```

3. **Child element nesting**: Use `&` for nested styles
   ```scss
   .lead-link {
     display: flex;
     
     &Icon {
       margin-right: 8px;
     }
     
     &Text {
       font-weight: bold;
     }
   }
   ```

## JSX Class Binding Rules

### Basic Usage
Match SCSS structure exactly in TSX:
```tsx
<div className={Styles.leadLink}>
  <span className={Styles.leadLinkIcon}>...</span>
  <span className={Styles.leadLinkText}>...</span>
</div>
```

### Long Classnames
If children's classnames become too long, use parent's classname as prefix:
```scss
.lead-link {
  &Icon { /* ... */ }
  &Text { /* ... */ }
}
```
```tsx
<div className={Styles.leadLink}>
  <span className={Styles.leadLinkIcon}>...</span>
  <span className={Styles.leadLinkText}>...</span>
</div>
```

### Multiple Classes
To combine multiple classes:
```tsx
<div className={[Styles.leadTag, Styles[type]].join(" ")}></div>
```

## Key Principles

1. **1:1 Naming Convention**: Maintain exact correspondence between SCSS class structure and TSX usage
2. **Scoped Styles**: All styles must be scoped under the top-level kebab-case class
3. **Modular Approach**: One folder per component with self-contained styles
4. **Consistency**: Follow the same pattern across all components for easy understanding and editing

## Summary Checklist

- ✅ One folder per component (PascalCase naming)
- ✅ Modular SCSS only (`index.module.scss`)
- ✅ Styles scoped under top-level kebab-case class using `&`
- ✅ JSX className usage matches SCSS structure exactly
- ✅ Import typography and theme utilities
- ✅ No global styles or styled-components