import React from "react";
import Styles from "./index.module.scss";
import { DraftMessageNewVersion } from "./components/DraftMessageNewVersion";
import type { EnrichedPersona } from "@app/types";
import type { Lead } from "@app/types";

type DraftMessageProps = {
  enrichedContacts: EnrichedPersona[];
  shortCode: string;
  leadId: string;
  onClose: () => void;
  initialMethod?: "email" | "linkedin";
  outreachStatus?: Lead["outreach_status"];
};

const DraftMessage: React.FC<DraftMessageProps> = ({
  enrichedContacts,
  shortCode,
  leadId,
  onClose,
  initialMethod,
  outreachStatus,
}) => {
  const rootClassName = Styles.draftMessage;

  return (
    <div className={rootClassName}>
      <DraftMessageNewVersion
        enrichedContacts={enrichedContacts}
        shortCode={shortCode}
        leadId={leadId}
        onClose={onClose}
        initialMethod={initialMethod}
        outreachStatus={outreachStatus}
      />
    </div>
  );
};

export default DraftMessage;
