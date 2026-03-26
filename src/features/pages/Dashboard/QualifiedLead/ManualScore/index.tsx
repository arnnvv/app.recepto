import { useMemo } from "react";
import { X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@store";
import { setScoreFilter } from "@store/slices/filter";
import { NavigationEvent, LeadUtilityEvent } from "@utils/constants/mixpanel-events";
import { ScoreOptionEnums } from "@utils/constants";
import { track } from "@services/analytics/mixpanel";
import styles from "./index.module.scss";

const ManualScoreFilter = () => {
  const dispatch = useAppDispatch();
  const scoreFilter = useAppSelector((state) => state.filter.scoreFilter);

  const scoreOptions = useMemo(
    () => [
      { value: ScoreOptionEnums.VERY_HIGH, label: ">70" },
      { value: ScoreOptionEnums.GREAT, label: ">50" },
      { value: ScoreOptionEnums.EXPLORATIVE, label: ">30" },
    ],
    []
  );

  const handleSelect = (value: ScoreOptionEnums) => {
    const nextValue = value ?? ScoreOptionEnums.ALL_SCORES;
    if (scoreFilter === nextValue) return;

    track(LeadUtilityEvent.FilterChange, {
      filter: "score_filter",
      from: scoreFilter,
      to: nextValue,
    });

    dispatch(setScoreFilter(nextValue));
  };

  const handleClear = () => {
    if (scoreFilter === ScoreOptionEnums.ALL_SCORES) return;

    track(NavigationEvent.FilterCleared, {
      source: "manual_leads_score_filter",
      previousFilter: scoreFilter,
    });

    dispatch(setScoreFilter(ScoreOptionEnums.ALL_SCORES));
  };

  return (
    <section className={styles.manualScoreFilter} aria-labelledby="manual-score-filter-heading">
      <header className={styles.header}>
        <h2 id="manual-score-filter-heading" className={styles.title}>
          Score Filters
        </h2>
        {scoreFilter !== ScoreOptionEnums.ALL_SCORES && (
          <button type="button" className={styles.clearButton} onClick={handleClear}>
            <X size={14} className={styles.clearButtonIcon} />
            Clear
          </button>
        )}
      </header>

      <div className={styles.chipGroup} role="radiogroup" aria-label="Score filters">
        {scoreOptions.map((option) => {
          const isSelected = scoreFilter === option.value;
          return (
            <label
              key={option.value}
              className={`${styles.chip} ${isSelected ? styles.chipSelected : ""}`}
              aria-pressed={isSelected}
            >
              <input
                type="radio"
                name="manual-score-filter"
                value={option.value}
                checked={isSelected}
                onChange={() => handleSelect(option.value)}
              />
              <span className={`${styles.chipIndicator} ${isSelected ? styles.chipIndicatorSelected : ""}`} />
              <span className={styles.chipLabel}>{option.label}</span>
            </label>
          );
        })}
      </div>
    </section>
  );
};

export default ManualScoreFilter;
