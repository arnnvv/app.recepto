export interface ChatMessage {
  id: string;
  type: "system" | "user";
  content: string;
  otherInformation?: {
    title?: string;
    description?: string;
  };
  actions?: Array<{
    id: string;
    label: string;
    isSelected: boolean;
  }>;
  actionConfig?: {
    type: "single" | "multi" | "text";
  };
}

export interface FormattedChatPair {
  query: string;
  reply: string;
}

/**
 * Formats chat messages into query-reply pairs
 * @param messages Array of chat messages
 * @returns Array of formatted query-reply pairs
 */
export const formatMessagesIntoQueryReplyPairs = (messages: ChatMessage[]): FormattedChatPair[] => {
  const pairs: FormattedChatPair[] = [];
  let currentQuery = "";

  for (let i = 0; i < messages.length; i++) {
    const message = messages[i];

    if (message.type === "system") {
      // If we have a previous query without a reply, we need to handle multiple AI messages
      if (currentQuery) {
        currentQuery += " " + message.content;
      } else {
        currentQuery = message.content;
      }
    } else if (message.type === "user" && currentQuery) {
      // We have a user response to the current query
      pairs.push({
        query: currentQuery.trim(),
        reply: message.content.trim(),
      });
      currentQuery = ""; // Reset for next pair
    }
  }

  return pairs;
};
