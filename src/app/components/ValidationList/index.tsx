import { useEffect, useState } from "react";
import styles from "./index.module.scss";

export type ValidationRule = {
  text: string;
  validate: () => boolean;
};

export const ValidationList = ({ rules, input }: { rules: ValidationRule[]; input: string }) => {
  const [results, setResults] = useState<boolean[]>([]);

  useEffect(() => {
    setResults(rules.map((rule) => rule.validate()));
  }, [rules, input]);

  return (
    <>
      <div className={styles.validationList}>
        {rules.map((rule, index) => (
          <div
            key={index}
            className={[
              styles.validationListItem,
              !input ? styles.stateInitial : results[index] ? styles.stateValid : styles.stateInvalid,
            ].join(" ")}
          >
            <div className={styles.validationListItemIcon}>
              {!input ? (
                <div className={styles.validationListItemIconDot}>
                  <li />
                </div>
              ) : results[index] ? (
                <svg
                  className={styles.validationListItemIconCheck}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg
                  className={styles.validationListItemIconCross}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              )}
            </div>
            <span className={styles.validationListItemText}>{rule.text}</span>
          </div>
        ))}
      </div>
    </>
  );
};
