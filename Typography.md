# Typography Guide

A comprehensive guide for using typography mixins in the LiveIntent Panel application.

## 📖 Table of Contents

- [Overview](#overview)
- [Typography System](#typography-system)
- [How to Import](#how-to-import)
- [Available Mixins](#available-mixins)
  - [Heading Mixins](#heading-mixins)
  - [Body Text Mixins](#body-text-mixins)
  - [Tag Mixins](#tag-mixins)
- [Usage Examples](#usage-examples)
- [Customization](#customization)
- [Best Practices](#best-practices)
- [Migration Guide](#migration-guide)

## Overview

The typography system provides consistent text styling across the application through SCSS mixins. Each mixin comes with sensible defaults and allows for customization through optional parameters.

### Key Features

- **Consistent Typography**: Standardized text styles across the application
- **Flexible Parameters**: Customize font-size, line-height, font-weight, and letter-spacing
- **Default Values**: Sensible defaults based on design system
- **Easy to Use**: Simple mixin includes with optional overrides

## Typography System

The typography system is organized into three main categories:

| Category      | Font Family       | Use Case                          |
| ------------- | ----------------- | --------------------------------- |
| **Headings**  | Plus Jakarta Sans | Page titles, section headers      |
| **Body Text** | Plus Jakarta Sans | Paragraphs, general content       |
| **Tags**      | Inter             | Labels, badges, small UI elements |

## How to Import

### Method 1: Import Utilities (Recommended)

```scss
@use "@utilities" as util;

.my-component {
  @include util.Heading-1();
}
```

### Method 2: Direct Import

```scss
@use "@utilities/typography/typography-heading" as headings;
@use "@utilities/typography/typography-body" as body;
@use "@utilities/typography/typography-tag" as tags;

.my-component {
  @include headings.Heading-1();
}
```

### Method 3: Import All Typography

```scss
@use "@utilities/typography" as typography;

.my-component {
  @include typography.Body-M();
}
```

## Available Mixins

### Heading Mixins

#### `Heading-Poster`

Large, prominent headings for hero sections and main page titles.

```scss
@mixin Heading-Poster(
  $font-size: 24px,
  $line-height: 32px,
  $font-weight: 600,
  $letter-spacing: 0px
);
```

**Default Styles:**

- Font Family: Plus Jakarta Sans
- Font Size: 24px
- Line Height: 32px
- Font Weight: 600
- Letter Spacing: 0px

#### `Heading-1`

Primary section headings.

```scss
@mixin Heading-1(
  $font-size: 16px,
  $line-height: 25px,
  $font-weight: 600,
  $letter-spacing: 0%
);
```

#### `Heading-2a`

Secondary headings with auto line height.

```scss
@mixin Heading-2a(
  $font-size: 14px,
  $line-height: auto,
  $font-weight: 600,
  $letter-spacing: 0px
);
```

#### `Heading-2b`

Secondary headings with defined line height.

```scss
@mixin Heading-2b(
  $font-size: 14px,
  $line-height: 130%,
  $font-weight: 500,
  $letter-spacing: 0px
);
```

### Body Text Mixins

#### `Body-1`

Primary body text for paragraphs and general content.

```scss
@mixin Body-1(
  $font-size: 14px,
  $line-height: 150%,
  $font-weight: 500,
  $letter-spacing: 0%
);
```

**Default Styles:**

- Font Family: Plus Jakarta Sans
- Font Size: 14px
- Line Height: 150%
- Font Weight: 500
- Letter Spacing: 0%

#### `Body-2`

Smaller body text for secondary content.

```scss
@mixin Body-2(
  $font-size: 12px,
  $line-height: 140%,
  $font-weight: 500,
  $letter-spacing: 0px
);
```

#### `Body-3`

Small body text for captions and fine print.

```scss
@mixin Body-3(
  $font-size: 11px,
  $line-height: auto,
  $font-weight: 600,
  $letter-spacing: 0px
);
```

### Tag Mixins

#### `Tag-1`

Primary tags and badges.

```scss
@mixin Tag-1(
  $font-size: 14px,
  $line-height: auto,
  $font-weight: 600,
  $letter-spacing: 0%
);
```

**Default Styles:**

- Font Family: Inter
- Font Size: 14px
- Line Height: auto
- Font Weight: 600
- Letter Spacing: 0%

#### `Tag-2`

Medium-sized tags.

```scss
@mixin Tag-2(
  $font-size: 12px,
  $line-height: 130%,
  $font-weight: 600,
  $letter-spacing: 0px
);
```

#### `Tag-3`

Small tags and labels.

```scss
@mixin Tag-3(
  $font-size: 11px,
  $line-height: auto,
  $font-weight: 600,
  $letter-spacing: 0px
);
```

## Usage Examples

### Basic Usage (Default Values)

```scss
@use "@utilities" as util;

.page-title {
  @include util.Heading-Poster();
  color: #333;
}

.content-text {
  @include util.Body-1();
  color: #666;
}

.status-badge {
  @include util.Tag-2();
  background-color: #f0f0f0;
  padding: 4px 8px;
  border-radius: 4px;
}
```

### Customized Usage

```scss
@use "@utilities" as util;

// Custom font size only
.large-heading {
  @include util.Heading-1($font-size: 20px);
}

// Multiple custom parameters
.custom-body-text {
  @include util.Body-1($font-size: 16px, $line-height: 160%, $font-weight: 400);
}

// Using named parameters (recommended for clarity)
.special-tag {
  @include util.Tag-1(
    $font-size: 16px,
    $font-weight: 700,
    $letter-spacing: 0.5px
  );
}
```

### Real-World Component Example

```scss
@use "@theme" as theme;
@use "@utilities" as util;

.lead-tag {
  @include util.Tag-2($font-weight: 700);

  background-color: theme.$Recepto-Brand-50;
  color: theme.$Recepto-Brand-700;
  padding: 0.25rem 0.5rem;
  border-radius: 25px;
  border: 1px solid theme.$Recepto-Brand-200;

  display: flex;
  align-items: center;
  gap: 0.25rem;
  width: fit-content;

  &--priority {
    @include util.Tag-1($font-size: 13px);
    background-color: theme.$Recepto-Error-50;
    color: theme.$Recepto-Error-700;
    border-color: theme.$Recepto-Error-200;
  }

  &__icon {
    width: 12px;
    height: 12px;
  }
}
```

### Responsive Typography

```scss
@use "@utilities" as util;

.responsive-heading {
  @include util.Heading-2a();

  @media (min-width: 768px) {
    @include util.Heading-1();
  }

  @media (min-width: 1024px) {
    @include util.Heading-Poster($font-size: 28px);
  }
}
```

## Customization

### Common Customization Patterns

#### Adjusting Font Size Only

```scss
.larger-text {
  @include util.Body-1($font-size: 16px);
}
```

#### Changing Font Weight

```scss
.bold-heading {
  @include util.Heading-2b($font-weight: 700);
}
```

#### Custom Line Height

```scss
.tight-spacing {
  @include util.Body-1($line-height: 120%);
}
```

#### Letter Spacing for Headers

```scss
.spaced-heading {
  @include util.Heading-1($letter-spacing: 1px);
}
```

### Parameter Reference

| Parameter         | Type                      | Description              | Examples                           |
| ----------------- | ------------------------- | ------------------------ | ---------------------------------- |
| `$font-size`      | Length                    | Font size in px, rem, em | `14px`, `1rem`, `0.875em`          |
| `$line-height`    | Length/Percentage/Keyword | Line height              | `150%`, `1.5`, `auto`, `24px`      |
| `$font-weight`    | Number/Keyword            | Font weight              | `400`, `500`, `600`, `700`, `bold` |
| `$letter-spacing` | Length/Percentage         | Letter spacing           | `0px`, `0.5px`, `1%`               |

## Best Practices

### 1. Use Semantic Naming

```scss
// ✅ Good
.article-title {
  @include util.Heading-1();
}

.article-content {
  @include util.Body-1();
}

// ❌ Avoid
.big-text {
  @include util.Heading-1();
}
```

### 2. Consistent Parameter Usage

```scss
// ✅ Good - Use named parameters for clarity
.custom-heading {
  @include util.Heading-1($font-size: 18px, $font-weight: 700);
}

// ❌ Confusing - Positional parameters
.custom-heading {
  @include util.Heading-1(18px, 25px, 700, 0px);
}
```

### 3. Combine with Theme Colors

```scss
@use "@theme" as theme;
@use "@utilities" as util;

.error-message {
  @include util.Body-2($font-weight: 600);
  color: theme.$Recepto-Error-700;
}
```

### 4. Create Component Variants

```scss
.button {
  @include util.Body-1($font-weight: 600);

  &--large {
    @include util.Heading-2a();
  }

  &--small {
    @include util.Body-3();
  }
}
```

### 5. Responsive Typography Strategy

```scss
.hero-title {
  // Mobile first
  @include util.Heading-1();

  @media (min-width: 768px) {
    @include util.Heading-Poster();
  }

  @media (min-width: 1200px) {
    @include util.Heading-Poster($font-size: 32px);
  }
}
```

## Migration Guide

### From Inline Styles to Mixins

#### Before

```scss
.old-heading {
  font-family: "Plus Jakarta Sans", sans-serif;
  font-size: 16px;
  font-weight: 600;
  line-height: 25px;
  letter-spacing: 0%;
}
```

#### After

```scss
@use "@utilities" as util;

.new-heading {
  @include util.Heading-1();
}
```

### From Custom CSS to Mixins

#### Before

```scss
.lead-tag {
  font-family: "Inter", sans-serif;
  font-size: 12px;
  font-weight: 600;
  line-height: 130%;
}
```

#### After

```scss
@use "@utilities" as util;

.lead-tag {
  @include util.Tag-2();
}
```

### Gradual Migration Strategy

1. **Identify Typography Patterns**: Find repeated font styles in your codebase
2. **Map to Mixins**: Match existing styles to appropriate mixins
3. **Replace Gradually**: Update components one by one
4. **Test Thoroughly**: Ensure visual consistency is maintained
5. **Remove Old Styles**: Clean up redundant CSS after migration

### Common Migration Issues

#### Issue: Different Font Families

```scss
// If you have custom font family requirements
.special-text {
  @include util.Body-1();
  font-family: "Custom Font", sans-serif; // Override after mixin
}
```

#### Issue: Non-standard Sizes

```scss
// Use custom parameters for non-standard sizes
.unique-size {
  @include util.Body-1($font-size: 15px); // Custom size
}
```

## Troubleshooting

### Common Issues

1. **Mixin Not Found**

   ```scss
   // ❌ Error: Mixin not found
   .text {
     @include typography.Heading-Title-L();
   }

   // ✅ Solution: Import utilities
   @use "@utilities" as util;
   .text {
     @include util.Heading-1();
   }
   ```

2. **Unexpected Font Family**

   - Check if you're overriding the font-family after the mixin
   - Ensure the font files are properly loaded

3. **Parameter Not Working**

   ```scss
   // ❌ Wrong parameter name
   @include util.Body-1($size: 16px);

   // ✅ Correct parameter name
   @include util.Body-1($font-size: 16px);
   ```

## Contributing

When adding new typography mixins:

1. Follow the existing naming convention
2. Include all four parameters with sensible defaults
3. Use consistent font families per category
4. Update this documentation
5. Add usage examples

---

**Need Help?** Check the existing components in `src/app/components/` for real-world examples of typography mixin usage.
