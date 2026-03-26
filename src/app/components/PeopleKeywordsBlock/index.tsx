import React from "react";
import TagInput from "../TagInput";
import Styles from "./index.module.scss";

interface PeopleKeywordsBlockProps {
  includeKeywords: string[];
  onIncludeKeywordsChange: (keywords: string[]) => void;
  excludeKeywords: string[];
  onExcludeKeywordsChange: (keywords: string[]) => void;
  matchType: "any" | "all";
  onMatchTypeChange: (type: "any" | "all") => void;
}

const PeopleKeywordsBlock: React.FC<PeopleKeywordsBlockProps> = ({
  includeKeywords,
  onIncludeKeywordsChange,
  excludeKeywords,
  onExcludeKeywordsChange,
  matchType,
  onMatchTypeChange,
}) => {
  return (
    <div className={Styles.peopleKeywordsBlock}>
      <div className={Styles.peopleKeywordsBlockHeader}>
        <div className={Styles.peopleKeywordsBlockTitle}>People keywords</div>
        <span className={Styles.actionLink}>Clear</span>
      </div>

      <div className={Styles.peopleKeywordsBlockContent}>
        <div className={Styles.keywordsSection}>
          <div className={Styles.keywordInputGroup}>
            <label className={Styles.keywordLabel}>Include keywords</label>
            <TagInput
              tags={includeKeywords}
              onTagsChange={onIncludeKeywordsChange}
              placeholder="E.g. automation, AI, machine learning"
            />
          </div>

          <div className={Styles.keywordInputGroup}>
            <label className={Styles.keywordLabel}>Exclude keywords</label>
            <TagInput
              tags={excludeKeywords}
              onTagsChange={onExcludeKeywordsChange}
              placeholder="E.g. intern, student, retired"
            />
          </div>
        </div>

        <div className={Styles.matchTypeSection}>
          <div className={Styles.matchTypeLabel}>Match type</div>
          <div className={Styles.radioGroup}>
            <label className={Styles.radioLabel}>
              <input
                type="radio"
                name="matchType"
                value="any"
                checked={matchType === "any"}
                onChange={() => onMatchTypeChange("any")}
                className={Styles.radioInput}
              />
              <span className={Styles.radioText}>Match any</span>
            </label>
            <label className={Styles.radioLabel}>
              <input
                type="radio"
                name="matchType"
                value="all"
                checked={matchType === "all"}
                onChange={() => onMatchTypeChange("all")}
                className={Styles.radioInput}
              />
              <span className={Styles.radioText}>Match all</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PeopleKeywordsBlock;
