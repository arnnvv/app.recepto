import { useCallback, useEffect, useState } from "react";
import { BlockerFunction, useBlocker } from "react-router-dom";

export type CallbackPromptProps = {
  skipPrompt?: boolean;
  promptMessage?: string;
};

export const useCallbackPrompt = ({
  skipPrompt = false,
  promptMessage = "There are some unsaved changes, Are you sure you want to leave this page?",
}: CallbackPromptProps) => {
  const [showPrompt, setShowPrompt] = useState(false);

  const handleBlockedNavigation = useCallback<BlockerFunction>(
    ({ currentLocation, nextLocation }) => {
      // If `skipPrompt` is true, then we don't show the prompt
      if (!skipPrompt && nextLocation.pathname !== currentLocation.pathname) {
        setShowPrompt(true);
        return true;
      }

      return false;
    },
    [skipPrompt]
  );

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (skipPrompt) return;
      e.preventDefault();
      return promptMessage;
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  });

  const blocker = useBlocker(handleBlockedNavigation);

  const cancelNavigation = useCallback(() => {
    setShowPrompt(false);
    blocker.reset?.();
  }, [blocker]);

  const confirmNavigation = useCallback(() => {
    setShowPrompt(false);
    blocker.proceed?.();
  }, [blocker]);

  return { showPrompt, confirmNavigation, cancelNavigation };
};
