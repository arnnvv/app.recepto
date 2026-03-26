import { useEffect, useRef } from "react";

type Modifier = "Control" | "Alt" | "Shift" | "Meta";

function parseKeyCombo(combo: string) {
  const parts = combo.split("+").map((p) => p.trim());
  const modifiers = new Set<Modifier>();
  let mainKey = "";

  for (const part of parts) {
    const lower = part.toLowerCase();
    if (["control", "ctrl"].includes(lower)) modifiers.add("Control");
    else if (lower === "alt") modifiers.add("Alt");
    else if (lower === "shift") modifiers.add("Shift");
    else if (["meta", "cmd", "command"].includes(lower)) modifiers.add("Meta");
    else mainKey = part;
  }

  return { mainKey, modifiers };
}

export type UseKeyPressOptions = {
  /** When false, the key is not handled (no preventDefault, no callback). Use to skip when focus is in an input/textarea. */
  when?: () => boolean;
};

const useKeyPress = (combo: string, callback: () => void, options?: UseKeyPressOptions) => {
  const triggeredRef = useRef(false);
  const comboRef = useRef(parseKeyCombo(combo));
  const whenRef = useRef(options?.when);
  whenRef.current = options?.when;

  useEffect(() => {
    comboRef.current = parseKeyCombo(combo);
  }, [combo]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (whenRef.current && !whenRef.current()) return;

      const { mainKey, modifiers } = comboRef.current;

      const modifiersMatch =
        (!modifiers.has("Control") || e.ctrlKey) &&
        (!modifiers.has("Alt") || e.altKey) &&
        (!modifiers.has("Shift") || e.shiftKey) &&
        (!modifiers.has("Meta") || e.metaKey);

      const keyMatch = e.key === mainKey;

      if (keyMatch && modifiersMatch && !triggeredRef.current) {
        e.preventDefault();
        triggeredRef.current = true;
        callback();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const { mainKey, modifiers } = comboRef.current;
      if (
        e.key === mainKey ||
        (modifiers.has("Control") && e.key === "Control") ||
        (modifiers.has("Alt") && e.key === "Alt") ||
        (modifiers.has("Shift") && e.key === "Shift") ||
        (modifiers.has("Meta") && e.key === "Meta")
      ) {
        triggeredRef.current = false;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [callback]);
};

export default useKeyPress;
