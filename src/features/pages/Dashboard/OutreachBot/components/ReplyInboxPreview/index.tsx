import React from "react";
import Avatar from "@components/Avatar";
import Styles from "./index.module.scss";

export interface ReplyInboxItem {
  id: string;
  name: string;
  snippet: string;
}

interface ReplyInboxPreviewProps {
  items: ReplyInboxItem[];
}

const SNIPPET_MAX_LENGTH = 48;

const truncateSnippet = (text: string, maxLen: number): string => {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen).trim()}…`;
};

const ReplyInboxPreview: React.FC<ReplyInboxPreviewProps> = ({ items }) => {
  if (items.length === 0) {
    return (
      <div className={Styles.replyInboxPreview}>
        <p className={Styles.emptyText}>No replies yet.</p>
      </div>
    );
  }

  return (
    <div className={Styles.replyInboxPreview}>
      <ul className={Styles.replyList}>
        {items.map((item) => {
          const snippet = truncateSnippet(item.snippet, SNIPPET_MAX_LENGTH);
          return (
            <li key={item.id} className={Styles.replyCard}>
              <span className={Styles.replyAvatar}>
                <Avatar name={item.name} size="sm" />
              </span>
              <div className={Styles.replyContent}>
                <span className={Styles.replyName}>{item.name}</span>
                <p className={Styles.replySnippet}>{snippet}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default ReplyInboxPreview;
