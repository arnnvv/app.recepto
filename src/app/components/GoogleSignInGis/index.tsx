import { useEffect, useRef } from "react";
import Styles from "./index.module.scss";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            login_hint?: string;
          }) => void;
          renderButton: (
            element: HTMLElement,
            config: {
              type?: "standard" | "icon";
              size?: "large" | "medium" | "small";
              theme?: "outline" | "filled_blue" | "filled_black";
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
              shape?: "rectangular" | "pill" | "circle" | "square";
              logo_alignment?: "left" | "center";
              width?: number;
            }
          ) => void;
        };
      };
    };
  }
}

type GoogleSignInGisProps = {
  clientId: string;
  onCredential: (credential: string) => void;
  loginHint?: string;
  disabled?: boolean;
};

const GoogleSignInGis = ({ clientId, onCredential, loginHint, disabled }: GoogleSignInGisProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!clientId || !containerRef.current || disabled) return;

    const initGis = () => {
      if (typeof window.google?.accounts?.id?.initialize !== "function") return;

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: ({ credential }) => onCredential(credential),
        ...(loginHint && { login_hint: loginHint }),
      });

      if (containerRef.current) {
        window.google.accounts.id.renderButton(containerRef.current, {
          type: "standard",
          size: "large",
          theme: "outline",
          text: "signin_with",
          shape: "rectangular",
          logo_alignment: "left",
        });
      }
    };

    if (window.google?.accounts?.id) {
      initGis();
    } else {
      const checkInterval = setInterval(() => {
        if (window.google?.accounts?.id) {
          clearInterval(checkInterval);
          initGis();
        }
      }, 100);
      return () => clearInterval(checkInterval);
    }
  }, [clientId, onCredential, loginHint, disabled]);

  if (!clientId || disabled) return null;

  return (
    <div className={Styles.googleSignInGis} data-disabled={disabled}>
      <div ref={containerRef} />
    </div>
  );
};

export default GoogleSignInGis;
