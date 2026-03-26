import React from "react";
import { AlertCircle, RefreshCw, HelpCircle } from "lucide-react";
import Styles from "./index.module.scss";

interface ErrorBoundaryDisplayProps {
  error: Error | null;
  errorInfo?: {
    componentStack?: string;
    errorBoundary?: string;
  };
  onRetry?: () => void;
  onContactSupport?: () => void;
  className?: string;
}

const ErrorBoundaryDisplay: React.FC<ErrorBoundaryDisplayProps> = ({
  error,
  errorInfo,
  onRetry,
  onContactSupport,
  className = "",
}) => {
  if (!error) return null;

  const getErrorType = (error: Error) => {
    if (error.name === "ChunkLoadError" || error.message.includes("Loading chunk")) {
      return "network";
    }
    if (error.message.includes("401") || error.message.includes("unauthorized")) {
      return "auth";
    }
    if (error.message.includes("403") || error.message.includes("forbidden")) {
      return "permission";
    }
    if (error.message.includes("500") || error.message.includes("server")) {
      return "server";
    }
    return "general";
  };

  const errorType = getErrorType(error);

  const getErrorContent = () => {
    switch (errorType) {
      case "network":
        return {
          title: "Connection Issue",
          description: "Unable to load the latest data. Please check your internet connection and try again.",
          action: "Retry Connection",
          showSupport: false,
        };
      case "auth":
        return {
          title: "Authentication Required",
          description: "Your session has expired. Please log in again to continue.",
          action: "Sign In Again",
          showSupport: false,
        };
      case "permission":
        return {
          title: "Access Denied",
          description:
            "You don't have permission to access this feature. Contact your administrator if this seems incorrect.",
          action: "Contact Admin",
          showSupport: true,
        };
      case "server":
        return {
          title: "Server Error",
          description: "We're experiencing technical difficulties. Our team has been notified and is working on a fix.",
          action: "Try Again",
          showSupport: true,
        };
      default:
        return {
          title: "Something went wrong",
          description:
            "An unexpected error occurred. Please try refreshing the page or contact support if the problem persists.",
          action: "Refresh Page",
          showSupport: true,
        };
    }
  };

  const content = getErrorContent();

  const handleAction = () => {
    switch (errorType) {
      case "network":
      case "server":
      case "general":
        onRetry ? onRetry() : window.location.reload();
        break;
      case "auth":
        window.location.href = "/auth/login";
        break;
      case "permission":
        onContactSupport?.();
        break;
    }
  };

  return (
    <div className={`${Styles.errorContainer} ${className}`}>
      <div className={Styles.errorCard}>
        <div className={Styles.errorIcon}>
          <AlertCircle size={24} />
        </div>

        <div className={Styles.errorContent}>
          <h3 className={Styles.errorTitle}>{content.title}</h3>
          <p className={Styles.errorDescription}>{content.description}</p>

          {process.env.NODE_ENV === "development" && (
            <details className={Styles.errorDetails}>
              <summary>Technical Details</summary>
              <div className={Styles.errorStack}>
                <p>
                  <strong>Error:</strong> {error.message}
                </p>
                <p>
                  <strong>Stack:</strong>
                </p>
                <pre>{error.stack}</pre>
                {errorInfo?.componentStack && (
                  <>
                    <p>
                      <strong>Component Stack:</strong>
                    </p>
                    <pre>{errorInfo.componentStack}</pre>
                  </>
                )}
              </div>
            </details>
          )}
        </div>

        <div className={Styles.errorActions}>
          <button className={Styles.primaryAction} onClick={handleAction}>
            <RefreshCw size={16} />
            {content.action}
          </button>

          {content.showSupport && (
            <button
              className={Styles.secondaryAction}
              onClick={onContactSupport || (() => window.open("mailto:support@recepto.ai"))}
            >
              <HelpCircle size={16} />
              Contact Support
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ErrorBoundaryDisplay;
