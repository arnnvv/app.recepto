import Styles from "./index.module.scss";

const removeEmoji = (text: string): string => {
  return text
    .replace(
      /^[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]\s*/gu,
      ""
    )
    .trim();
};

const getColorVariant = (text: string): string => {
  const cleanText = removeEmoji(text);

  const words = cleanText.split(" ").filter((word) => word.length > 0);
  let asciiSum = 0;

  words.forEach((word) => {
    if (word.length > 0) {
      asciiSum += word.charAt(0).toLowerCase().charCodeAt(0);
    }
  });

  if (asciiSum === 0) {
    asciiSum = cleanText.length;
  }

  const variantNumber = (asciiSum % 6) + 1;

  return `variant${variantNumber}`;
};

const IntentTag = ({ intent }: { intent: string }) => {
  const colorVariant = getColorVariant(intent);

  return <div className={`${Styles.intentTag} ${Styles[colorVariant]}`}>{intent}</div>;
};

export default IntentTag;
