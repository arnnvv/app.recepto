import React from "react";
import { AlertTriangle } from "lucide-react";
import Styles from "./IssueCell.module.scss";

interface IssueCellProps {
  isSmtpSuccess: boolean;
  isImapSuccess: boolean;
  smtpError: string | null;
  imapError: string | null;
}

const IssueCell: React.FC<IssueCellProps> = ({ isSmtpSuccess, isImapSuccess, smtpError, imapError }) => {
  const hasIssue = !isSmtpSuccess || !isImapSuccess;

  if (!hasIssue) {
    return <div className={Styles.issueCell}>—</div>;
  }

  const getIssueType = () => {
    if (!isSmtpSuccess && !isImapSuccess) return "SMTP & IMAP";
    if (!isSmtpSuccess) return "SMTP";
    return "IMAP";
  };

  const getErrorMessage = () => {
    if (smtpError) return smtpError;
    if (imapError) return imapError;
    return "Configuration issue";
  };

  return (
    <div className={Styles.issueCell}>
      <div className={Styles.issueBadge} title={getErrorMessage()}>
        <AlertTriangle size={14} className={Styles.icon} />
        <span className={Styles.label}>{getIssueType()}</span>
      </div>
    </div>
  );
};

export default IssueCell;
