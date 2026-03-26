import React from "react";

/**
 * Highlights matching text in a string by wrapping matches in a <mark> tag
 * @param text - The text to search in
 * @param query - The search query to highlight
 * @returns React node with highlighted text
 */
export const highlightText = (text: string, query: string): React.ReactNode => {
  if (!query.trim() || !text) {
    return text;
  }

  const queryLower = query.toLowerCase().trim();
  const textLower = text.toLowerCase();
  const parts: Array<{ text: string; isMatch: boolean }> = [];
  let lastIndex = 0;
  let searchIndex = 0;

  // Find all matches (case-insensitive)
  while ((searchIndex = textLower.indexOf(queryLower, lastIndex)) !== -1) {
    // Add non-matching text before the match
    if (searchIndex > lastIndex) {
      parts.push({
        text: text.substring(lastIndex, searchIndex),
        isMatch: false,
      });
    }

    // Add the matching text
    parts.push({
      text: text.substring(searchIndex, searchIndex + query.length),
      isMatch: true,
    });

    lastIndex = searchIndex + queryLower.length;
  }

  // Add remaining text after last match
  if (lastIndex < text.length) {
    parts.push({
      text: text.substring(lastIndex),
      isMatch: false,
    });
  }

  // If no matches found, return original text
  if (parts.length === 0) {
    return text;
  }

  // Render parts with highlights
  return (
    <>
      {parts.map((part, index) =>
        part.isMatch ? (
          <mark key={index} className="highlight-match">
            {part.text}
          </mark>
        ) : (
          <span key={index}>{part.text}</span>
        )
      )}
    </>
  );
};
