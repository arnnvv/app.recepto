import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./index.module.scss";
import Typewriter from "@components/Typewriter";

type Props = {
  availableOptions: string[];
  addOption: (option: string) => void;
  hint: string;
  addBtn?: boolean;
  addButtonText?: string;
};

const ConfigurationDropdown = (props: Props) => {
  const { availableOptions, addOption, addBtn = false, addButtonText } = props;
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Split the hint text by commas for the typewriter effect
  const hintSentences = props.hint.split(",").map((s) => s.trim());
  const hasMultipleSentences = hintSentences.length > 1;

  const handleClickOutside = useCallback((event: MouseEvent) => {
    if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
      setIsOpen(false);
      setSearchTerm("");
    }
  }, []);

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [handleClickOutside]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const filteredOptions = availableOptions.filter((option) => option.toLowerCase().includes(searchTerm.toLowerCase()));

  const handleAddBtn = () => {
    if (searchTerm.trim()) {
      addOption(searchTerm);
      setSearchTerm("");
    }
  };

  return (
    <>
      <div ref={dropdownRef} className={styles.configurationDropdown}>
        {!isOpen ? (
          <div className={styles.configurationDropdownTriggerContainer}>
            <button onClick={() => setIsOpen(true)} className={styles.configurationDropdownTrigger}>
              {hasMultipleSentences ? (
                <Typewriter sentences={hintSentences} typingSpeed={50} deletingSpeed={30} pauseTime={1500} />
              ) : (
                <span>{hintSentences[0]}</span>
              )}
              {!addBtn && <ChevronDown className={styles.configurationDropdownTriggerIcon} />}
            </button>
            {addBtn && (
              <div className={styles.configurationDropdownTriggerAddbtn} onClick={handleAddBtn}>
                Add +
              </div>
            )}
          </div>
        ) : (
          <div className={styles.configurationDropdownTriggerContainer}>
            <div className={styles.configurationDropdownSearch}>
              <div className={styles.configurationDropdownSearchContainer}>
                <input
                  ref={inputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={`Search ${hintSentences[0]}`}
                  className={styles.configurationDropdownSearchInput}
                />
              </div>
            </div>
            {addBtn && (
              <div className={styles.configurationDropdownTriggerAddbtn} onClick={handleAddBtn}>
                Add +
              </div>
            )}
          </div>
        )}

        {isOpen && (
          <div className={styles.configurationDropdownMenu}>
            <div className={styles.configurationDropdownMenuContent}>
              {filteredOptions.map((option) => (
                <div
                  key={option}
                  onClick={() => {
                    addOption(option);
                    setSearchTerm("");
                  }}
                  className={styles.configurationDropdownMenuContentItem}
                >
                  {option}
                </div>
              ))}
              {filteredOptions.length === 0 && (
                <div className={styles.configurationDropdownMenuContentEmpty}>
                  {addButtonText ?? "No matching triggers found"}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default ConfigurationDropdown;
