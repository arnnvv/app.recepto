import React, { useState, useEffect } from "react";
import styles from "./index.module.scss";

interface TypewriterProps {
  sentences: string[];
  typingSpeed?: number;
  deletingSpeed?: number;
  pauseTime?: number;
  onTextChange?: (text: string) => void;
}

const Typewriter: React.FC<TypewriterProps> = ({
  sentences,
  typingSpeed = 100,
  deletingSpeed = 50,
  pauseTime = 2000,
  onTextChange,
}) => {
  const [currentSentenceIndex, setCurrentSentenceIndex] = useState(0);
  const [currentText, setCurrentText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  // If there's only one sentence, set it immediately without animation
  useEffect(() => {
    if (sentences.length === 1) {
      setCurrentText(sentences[0]);
      onTextChange?.(sentences[0]);
    }
  }, [sentences, onTextChange]);

  useEffect(() => {
    // Skip animation for single sentence
    if (sentences.length <= 1) return;

    const currentSentence = sentences[currentSentenceIndex];

    const handleTyping = () => {
      if (!isDeleting) {
        // Typing
        if (currentText === currentSentence) {
          // Pause at the end of typing
          setTimeout(() => setIsDeleting(true), pauseTime);
          return;
        }
        const newText = currentSentence.slice(0, currentText.length + 1);
        setCurrentText(newText);
        onTextChange?.(newText);
      } else {
        // Deleting
        if (currentText === "") {
          setIsDeleting(false);
          setCurrentSentenceIndex((prev) => (prev + 1) % sentences.length);
          return;
        }
        const newText = currentSentence.slice(0, currentText.length - 1);
        setCurrentText(newText);
        onTextChange?.(newText);
      }
    };

    const timer = setTimeout(handleTyping, isDeleting ? deletingSpeed : typingSpeed);

    return () => clearTimeout(timer);
  }, [currentText, currentSentenceIndex, isDeleting, sentences, typingSpeed, deletingSpeed, pauseTime, onTextChange]);

  return (
    <div className={styles.typewriter}>
      <span>{currentText}</span>
      {sentences.length > 1 && <span className={styles.typewriterCursor}>|</span>}
    </div>
  );
};

export default Typewriter;
