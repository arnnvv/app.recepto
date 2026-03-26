import React, { Component, ReactNode } from "react";
import ErrorBoundaryDisplay from "@app/components/ErrorBoundaryDisplay";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: {
    componentStack?: string;
  } | null;
}

class EnhancedErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Error caught by boundary:", error, errorInfo);

    this.setState({
      error,
      errorInfo: {
        componentStack: errorInfo.componentStack || undefined,
      },
    });

    // Log error to monitoring service
    if (process.env.NODE_ENV === "production") {
      // You can integrate with services like Sentry, LogRocket, etc.
      console.error("Production error:", {
        error: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: new Date().toISOString(),
      });
    }
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  handleContactSupport = () => {
    const errorDetails = {
      error: this.state.error?.message,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
    };

    const subject = encodeURIComponent("Bug Report - Billing Settings Error");
    const body = encodeURIComponent(
      `Hello Recepto Support,

I encountered an error in the billing settings page:

Error: ${errorDetails.error}
Time: ${errorDetails.timestamp}
URL: ${errorDetails.url}
Browser: ${errorDetails.userAgent}

Please help me resolve this issue.

Thank you!`
    );

    window.open(`mailto:support@recepto.ai?subject=${subject}&body=${body}`);
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <ErrorBoundaryDisplay
          error={this.state.error}
          errorInfo={this.state.errorInfo || undefined}
          onRetry={this.handleRetry}
          onContactSupport={this.handleContactSupport}
        />
      );
    }

    return this.props.children;
  }
}

export default EnhancedErrorBoundary;
