import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import MediaInfoCard from "@components/MediaInfoCard";
import styles from "./index.module.scss";

type SignalProps = {
  signals: string[];
  setSignals: React.Dispatch<React.SetStateAction<string[]>>;
  keywords: string[];
  setKeywords: React.Dispatch<React.SetStateAction<string[]>>;
};

const Signals = (props: SignalProps) => {
  const { signals, setSignals, keywords, setKeywords } = props;
  const clickOutsideRef = useRef<HTMLDivElement>(null);
  const [mediaInfoCardOpen, setMediaInfoCardOpen] = useState(false);
  const [isMediaCardClicked, setIsMediaCardClicked] = useState(false);
  const [isMediaInfocardLeaving, setIsMediaInfocardLeaving] = useState(false);

  const [inputSignalValue, setInputSignalValue] = useState("");
  const [inputKeywordValue, setInputKeywordValue] = useState("");

  const handleAddSignals = () => {
    if (inputSignalValue.trim()) {
      setSignals([...signals, inputSignalValue]);
      setInputSignalValue("");
    }
  };

  const handleAdd = () => {
    if (inputKeywordValue.trim()) {
      setKeywords([...keywords, inputKeywordValue]);
      setInputKeywordValue("");
    }
  };

  const handleRemoveSignal = (index: number) => {
    setSignals(signals.filter((_, i) => i !== index));
  };

  const handleRemoveKeyword = (index: number) => {
    setKeywords(keywords.filter((_, i) => i !== index));
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (clickOutsideRef.current && !clickOutsideRef.current.contains(event.target as Node)) {
        setMediaInfoCardOpen(false);
        setIsMediaCardClicked(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (isMediaInfocardLeaving) {
      const timer = setTimeout(() => {
        setMediaInfoCardOpen(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isMediaInfocardLeaving]);

  return (
    <div className={styles.signals}>
      <div className={styles.signalsHeader}>
        <div className={styles.signalsHeaderTitleContainer}>
          <h3 className={styles.signalsHeaderTitle}>Signals</h3>
          {!isMediaCardClicked && (
            <span
              className={styles.signalsHeaderIcon}
              onClick={() => {
                setIsMediaCardClicked(true);
                setIsMediaInfocardLeaving(false);
              }}
              onMouseEnter={() => {
                setMediaInfoCardOpen(true);
                setIsMediaInfocardLeaving(false);
              }}
              onMouseLeave={() => setIsMediaInfocardLeaving(true)}
            >
              What does it mean ?
            </span>
          )}
        </div>

        {(isMediaCardClicked || mediaInfoCardOpen) && (
          <div ref={clickOutsideRef} className={styles.signalsHeaderDescriptionContainer}>
            <MediaInfoCard
              isClicked={setIsMediaInfocardLeaving}
              className={isMediaInfocardLeaving ? "leave" : ""}
              youtubeUrl="https://www.youtube.com/embed/h7Xys8VHXh8"
              title="What are Buyer Signals?"
              description="It's basically those golden opportunities where prospects are practically waving their hands, saying, 'I'm ready to buy!'"
            />
          </div>
        )}
      </div>

      <div className={styles.signalsContent}>
        <div>
          <p className={styles.signalsContentDescription}>Add intent signal examples</p>
          <p className={styles.signalsContentSubtitle}>
            Press "Add Signal" or Enter key to add multiple intent signals. Each signal helps us identify potential
            leads.
          </p>

          <div className={styles.signalsContentInputGroup}>
            <input
              className={styles.signalsContentInputGroupField}
              type="text"
              placeholder="e.g., 'looking for recommendations' or 'need help with implementation'"
              value={inputSignalValue}
              onChange={(e) => setInputSignalValue(e.target.value)}
            />
            <button className={styles.signalsContentInputGroupButton} onClick={handleAddSignals}>
              Add +
            </button>
          </div>

          <div className={styles.signalsContentList}>
            {signals.map((signal, index) => (
              <span key={index} className={styles.signalsContentListTag}>
                {signal}
                <button className={styles.signalsContentListTagRemove} onClick={() => handleRemoveSignal(index)}>
                  <X size={14} strokeWidth={3} className="cross-icon" />
                </button>
              </span>
            ))}
          </div>
        </div>
        <div>
          <p className={styles.keywordsContentDescription}>Add your Industry or domain keywords</p>
          <p className={styles.keywordsContentSubtitle}>
            Press "Add" or Enter key to add multiple keywords. Each keyword helps us identify potential leads.
          </p>

          <div className={styles.keywordsContentInputGroup}>
            <input
              className={styles.keywordsContentInputGroupField}
              type="text"
              placeholder="e.g Enterprise, Healthcare, B2B SaaS"
              value={inputKeywordValue}
              onChange={(e) => setInputKeywordValue(e.target.value)}
            />
            <button className={styles.keywordsContentInputGroupButton} onClick={handleAdd}>
              Add +
            </button>
          </div>

          <div className={styles.keywordsContentList}>
            {keywords.map((keyword, index) => (
              <span key={index} className={styles.keywordsContentListTag}>
                {keyword}
                <button className={styles.keywordsContentListTagRemove} onClick={() => handleRemoveKeyword(index)}>
                  <X size={10} strokeWidth={3} className="cross-icon" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signals;
