# LiveIntent Panel

A modern React application built with TypeScript, Vite, and AWS Amplify for lead management and marketing automation.

## 🏗️ Project Architecture

### Tech Stack

- **Frontend**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: SCSS with modular architecture
- **State Management**: Redux Toolkit
- **Routing**: React Router DOM
- **Backend**: AWS Amplify (Auth, APIs, Functions)
- **UI Components**: Material-UI, Lucide React
- **Charts**: Recharts
- **Authentication**: AWS Cognito
- **Analytics**: Mixpanel, Sentry
- **Development**: ESLint, Husky

### 📁 Project Structure

```
src/
├── app/                          # Core application setup
│   ├── components/              # Shared UI components
│   │   ├── Avatar/
│   │   ├── Button/
│   │   ├── Modal/
│   │   ├── LeadTag/            # Example component
│   │   └── ...
│   ├── context/                # React contexts
│   ├── hooks/                  # Custom React hooks
│   ├── layouts/                # Layout components
│   ├── services/               # API services
│   │   ├── amplify/           # AWS Amplify services
│   │   ├── analytics/         # Analytics services
│   │   ├── api/               # API clients
│   │   └── sentry/            # Error tracking
│   ├── store/                  # Redux store configuration
│   ├── types/                  # TypeScript type definitions
│   └── wrappers/              # Higher-order components
├── features/                    # Feature-based modules
│   ├── layouts/               # Feature-specific layouts
│   └── pages/                 # Page components
│       ├── Dashboard/         # Dashboard pages
│       ├── LeadSideBar/       # Lead management
│       ├── Login/             # Authentication
│       ├── Platform/          # Platform integrations
│       └── ...
├── utils/                      # Utility functions and styles
│   ├── styles/                # SCSS architecture
│   │   ├── theme/             # Theme variables (colors, etc.)
│   │   └── utilities/         # Mixins and utilities
│   │       ├── fonts/         # Font definitions
│   │       ├── responsive/    # Responsive mixins
│   │       └── typography/    # Typography mixins
│   ├── constants/             # Application constants
│   ├── data-utils/           # Data manipulation utilities
│   ├── validators/           # Form validation utilities
│   └── ...
└── amplify/                    # AWS Amplify configuration
    ├── auth/                  # Authentication setup
    ├── data/                  # Data models
    └── functions/             # Lambda functions
```

### 🎨 Style Architecture

The project uses a modular SCSS architecture with:

- **Theme System**: Centralized color variables and design tokens
- **Typography Mixins**: Consistent typography across the application
- **Responsive Utilities**: Breakpoint-based responsive design
- **Component-Scoped Styles**: Each component has its own SCSS file

#### Style Import Pattern

```scss
@use "@theme" as theme; // For colors and theme variables
@use "@utilities" as util; // For mixins and utilities
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and pnpm

### Installation

1. Clone the repository

```bash
git clone <repository-url>
cd liveintent-panel
```

2. Install dependencies

```bash
pnpm install
```

3. Start development server

```bash
pnpm dev
```

### Available Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm build:dev` - Build for development
- `pnpm build:prod` - Build for production
- `pnpm lint` - Run ESLint
- `pnpm preview` - Preview production build

## 📖 Documentation

- [Typography Guide](./Typography.md) - Comprehensive guide for using typography mixins

## 🔧 Development Guidelines

### Code Organization

- Use feature-based folder structure
- Keep components small and focused
- Use TypeScript for type safety
- Follow consistent naming conventions

### Styling

- Use SCSS modules for component styling
- Leverage typography mixins for consistent text styling
- Use theme variables for colors
- Follow responsive design principles

### State Management

- Use Redux Toolkit for global state
- Use React hooks for local component state
- Keep actions and reducers focused and minimal

## 🚀 Deployment

The application is deployed using AWS Amplify with automatic CI/CD pipeline.

### Production Dev Build

```bash
pnpm run build:dev
```

### Environment Variables

Configure environment variables in AWS Amplify console for:

- API endpoints
- Authentication settings
- Analytics keys
- Feature flags

# New Relic Setup Guide

This guide explains how New Relic has been integrated into your React application for comprehensive browser monitoring and user experience tracking.

## 🚀 What's Been Implemented

### **New Relic Browser Agent Integration**
- Installed `@newrelic/browser-agent` package
- Created centralized New Relic service at `src/app/services/newrelic/index.ts`
- Integrated with application entry point for automatic initialization

### **Environment Configuration**
Added the following environment variables to `src/utils/constants/environment.ts`:
```typescript
export const NEW_RELIC_LICENSE_KEY = import.meta.env.VITE_NEW_RELIC_LICENSE_KEY;
export const NEW_RELIC_APPLICATION_ID = import.meta.env.VITE_NEW_RELIC_APPLICATION_ID;
export const NEW_RELIC_ACCOUNT_ID = import.meta.env.VITE_NEW_RELIC_ACCOUNT_ID;
```

### **React Hook for Easy Usage**
Created `useNewRelic` hook at `src/app/hooks/useNewRelic.ts` with methods for:
- `trackPageAction()` - Track custom user actions
- `setCustomPageAttribute()` - Set page-specific attributes
- `identifyUser()` - Associate actions with user IDs
- `reportError()` - Manual error reporting
- `trackButtonClick()` - Track button interactions
- `trackFormSubmission()` - Track form submissions
- `trackPageView()` - Track SPA navigation
- `trackApiCall()` - Monitor API performance

### =**TypeScript Support**
Added New Relic type definitions to `src/vite-env.d.ts` for proper TypeScript support.

## 🔧 Setup Instructions

###  **Get New Relic Credentials**
  Sign up for a New Relic account at [newrelic.com](https://newrelic.com)
 Create a new Browser application
 Get your credentials:
   - **License Key**: Found in your account settings
   - **Application ID**: Found in your Browser app settings
   - **Account ID**: Found in your account settings

### **Set Environment Variables**
Create a `.env` file (or update existing one) with:
```bash
# New Relic Configuration
VITE_NEW_RELIC_LICENSE_KEY=your_license_key_here
VITE_NEW_RELIC_APPLICATION_ID=your_application_id_here
VITE_NEW_RELIC_ACCOUNT_ID=your_account_id_here
VITE_NEW_RELIC_AGENT_ID=your_agent_id_here
```

### **Verify Installation**
 Run your application: `pnpm dev`
 Open browser developer tools
 Check console for: "New Relic Browser Agent initialized successfully"
 Look for New Relic network requests in the Network tab

## 📊 Usage Examples

### Basic Usage in Components
```typescript
import { useNewRelic } from '@hooks/useNewRelic';

const MyComponent = () => {
  const { trackButtonClick, reportError, setCustomPageAttribute } = useNewRelic();

  useEffect(() => {
    // Set custom attributes for this page
    setCustomPageAttribute('component_name', 'MyComponent');
  }, []);

  const handleClick = () => {
    trackButtonClick('submit_button', { form_type: 'contact' });
  };

  return <button onClick={handleClick}>Submit</button>;
};
```

### Error Tracking
```typescript
try {
  await riskyOperation();
} catch (error) {
  reportError(error, { 
    operation: 'data_fetch',
    user_id: currentUser.id 
  });
}
```

### API Monitoring
```typescript
const fetchData = async () => {
  const startTime = Date.now();
  try {
    const response = await api.getData();
    trackApiCall('/api/data', Date.now() - startTime, response.status);
  } catch (error) {
    trackApiCall('/api/data', Date.now() - startTime, 500);
    reportError(error);
  }
};
```

### User Identification
```typescript
// When user logs in
useEffect(() => {
  if (user) {
    identifyUser(user.id);
    setCustomPageAttribute('user_tier', user.subscription_tier);
  }
}, [user]);
```

## 🎯 What Gets Tracked Automatically

### Page Performance
- Page load times
- JavaScript errors
- AJAX/fetch requests
- Resource loading times

### User Interactions
- Page views and navigation
- Browser session data
- Custom page actions

### Error Monitoring
- JavaScript exceptions
- Network errors
- Custom error reports







