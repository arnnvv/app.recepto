import React from "react";
import Styles from "./index.module.scss";
import Avatar from "@components/Avatar";

type Contact = {
  id: string;
  name?: string;
  designation?: string;
  photoUrl?: string;
};

interface ContactSelectorProps {
  contacts: Contact[];
  selectedContactId: string | null;
  onContactSelect: (contactId: string) => void;
  /** Contact id -> channel sent in this session (shows "LinkedIn sent" / "Email sent" tag). */
  sentByContactId?: Record<string, "email" | "linkedin">;
}

const ContactSelector: React.FC<ContactSelectorProps> = ({
  contacts,
  selectedContactId,
  onContactSelect,
  sentByContactId = {},
}) => {
  return (
    <div className={Styles.contactSelector}>
      <h3 className={Styles.contactSelectorTitle}>Select Contact</h3>
      <div className={Styles.contactSelectorList}>
        {contacts.map((contact) => (
          <div
            key={contact.id}
            className={`${Styles.contactSelectorItem} ${selectedContactId === contact.id ? Styles.selected : ""}`}
            onClick={() => onContactSelect(contact.id)}
          >
            <Avatar
              name={contact.name || "Unknown Person"}
              src={contact.photoUrl}
              size="md"
              className={Styles.contactSelectorAvatar}
            />
            <div className={Styles.contactSelectorInfo}>
              <div className={Styles.contactSelectorName}>{contact.name}</div>
              <div className={Styles.contactSelectorRoleRow}>
                <span className={Styles.contactSelectorRole}>{contact.designation}</span>
                {sentByContactId[contact.id] && (
                  <span className={Styles.contactSelectorSentTag}>
                    {sentByContactId[contact.id] === "linkedin" ? "LinkedIn sent" : "Email sent"}
                  </span>
                )}
              </div>
            </div>
            <div
              className={`${Styles.contactSelectorRadioButton} ${selectedContactId === contact.id ? Styles.selected : ""}`}
            >
              {selectedContactId === contact.id && <div className={Styles.contactSelectorRadioSelected} />}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ContactSelector;
