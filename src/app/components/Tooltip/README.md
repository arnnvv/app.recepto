# Enhanced Tooltip Component

The enhanced tooltip component provides a rich, interactive tooltip experience with support for images, headers, descriptions, and learn more links.

## Features

- **Rich Content**: Support for headers, descriptions, and images
- **Interactive Elements**: Clickable images and learn more buttons
- **Flexible Positioning**: Multiple placement options
- **Backward Compatibility**: Works with simple text tooltips
- **Accessibility**: Keyboard navigation and screen reader support

## Usage Examples

### Simple Tooltip (Backward Compatible)
```tsx
import Tooltip from '@components/Tooltip';

<Tooltip content="Simple tooltip text">
  <button>Hover me</button>
</Tooltip>
```

### Enhanced Tooltip with All Features
```tsx
import Tooltip from '@components/Tooltip';

<Tooltip
  header="Optimize Your Workflow"
  description="Click here to streamline your tasks. Automate repetitive processes and focus on your priorities."
  image={{
    src: "https://example.com/workflow-image.jpg",
    alt: "Workflow optimization",
    blogLink: "https://blog.example.com/workflow-tips"
  }}
  learnMore={{
    text: "Learn More",
    
    external: true
  }}
  placement="bottom-start"
>
  <button>Enhanced Tooltip</button>
</Tooltip>
```

### Using InfoIcon Component

#### Simple Info Icon
```tsx
import InfoIcon from '@components/InfoIcon';

<InfoIcon 
  tooltip="Simple explanation text"
  placement="top"
/>
```

#### Enhanced Info Icon
```tsx
import InfoIcon from '@components/InfoIcon';

<InfoIcon 
  header="Play Performance Funnel"
  description="Track how leads flow through your sales funnel from initial contact to final response."
  image={{
    src: "https://example.com/funnel-analytics.jpg",
    alt: "Sales funnel analytics",
    
  }}
  learnMore={{
    text: "Optimize Your Workflow",
    link: "https://recepto.ai/funnel-optimization",
    external: true
  }}
  placement="bottom-start"
/>
```

## Props

### Tooltip Component Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `content` | `React.ReactNode` | No | Simple content for backward compatibility |
| `header` | `string` | No | Tooltip header text |
| `description` | `string` | No | Tooltip description text |
| `image` | `ImageConfig` | No | Image configuration object |
| `learnMore` | `LearnMoreConfig` | No | Learn more button configuration |
| `placement` | `Placement` | No | Tooltip position (default: "top") |
| `disabled` | `boolean` | No | Disable tooltip (default: false) |
| `delayShow` | `number` | No | Show delay in ms (default: 200) |
| `delayHide` | `number` | No | Hide delay in ms (default: 0) |

### ImageConfig

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `src` | `string` | Yes | Image source URL |
| `alt` | `string` | Yes | Image alt text |
| `blogLink` | `string` | No | Optional link when image is clicked |

### LearnMoreConfig

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `text` | `string` | No | Button text (default: "Learn More") |
| `link` | `string` | Yes | Target URL |
| `external` | `boolean` | No | Open in new tab (default: false) |

## Styling

The component uses CSS modules for styling. Key classes:

- `.enhancedTooltip` - Main container
- `.tooltipImage` - Image container
- `.tooltipBody` - Content area
- `.tooltipHeader` - Header text
- `.tooltipDescription` - Description text
- `.learnMoreButton` - Learn more button

## Accessibility

- Keyboard navigation support
- Screen reader compatible
- Focus management
- ARIA attributes
- High contrast support
