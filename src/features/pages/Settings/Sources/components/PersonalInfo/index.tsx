import React, { useState } from "react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { useUpdateUserSubscriptionMutation } from "@services/api/backend/auth";
import { showToast } from "@components/CustomToast";
import { UserContact } from "@app/types";
import Styles from "./index.module.scss";

interface PersonalInfoProps {
  name: string;
  email: string;
  role: string;
  contact?: UserContact;
}

const PersonalInfo: React.FC<PersonalInfoProps> = ({ name = "", email = "", role = "", contact }) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [editName, setEditName] = useState(name);
  const [editPhone, setEditPhone] = useState<string | undefined>(
    contact?.phone ? `+${contact.country_code}${contact.phone}` : undefined
  );

  const [updateUser, { isLoading }] = useUpdateUserSubscriptionMutation();

  const handleSaveName = async () => {
    if (editName.trim() === name) {
      setIsEditingName(false);
      return;
    }

    try {
      await updateUser({ name: editName.trim() }).unwrap();
      setIsEditingName(false);
      showToast.success("Name updated successfully");
    } catch (error) {
      console.error("Failed to update name:", error);
      showToast.error("Failed to update name");
      setEditName(name); // Reset to original value
    }
  };

  const handleSavePhone = async () => {
    const originalPhoneWithCode = contact?.phone ? `+${contact.country_code}${contact.phone}` : undefined;

    if (editPhone === originalPhoneWithCode) {
      setIsEditingPhone(false);
      return;
    }

    try {
      let contactData = undefined;

      if (editPhone) {
        // Extract country code and phone number from the formatted phone number
        const phoneRegex = /^\+(\d{1,4})(.+)$/;
        const match = editPhone.match(phoneRegex);

        if (match) {
          const [, countryCode, phoneNumber] = match;
          contactData = {
            country_code: countryCode,
            phone: phoneNumber.replace(/\D/g, ""), // Remove any non-digit characters
          };
        } else {
          showToast.error("Please enter a valid phone number");
          return;
        }
      }

      await updateUser({ contact: contactData }).unwrap();
      setIsEditingPhone(false);
      showToast.success("Phone number updated successfully");
    } catch (error) {
      console.error("Failed to update phone number:", error);
      showToast.error("Failed to update phone number");
      setEditPhone(originalPhoneWithCode); // Reset to original value
    }
  };

  const handleCancelName = () => {
    setEditName(name);
    setIsEditingName(false);
  };

  const handleCancelPhone = () => {
    setEditPhone(contact?.phone ? `+${contact.country_code}${contact.phone}` : undefined);
    setIsEditingPhone(false);
  };
  return (
    <div className={Styles.personalInfoGrid}>
      <div className={Styles.infoGroup}>
        <label htmlFor="name">Name</label>
        <div className={Styles.editableField}>
          {isEditingName ? (
            <div className={Styles.editMode}>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className={Styles.infoInput}
                placeholder="Enter your name"
                disabled={isLoading}
                autoFocus
              />
              <div className={Styles.editActions}>
                <button onClick={handleSaveName} disabled={isLoading || !editName.trim()} className={Styles.saveBtn}>
                  Save
                </button>
                <button onClick={handleCancelName} disabled={isLoading} className={Styles.cancelBtn}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className={Styles.viewMode}>
              <input type="text" value={name} className={Styles.infoInput} placeholder="Enter your name" readOnly />
              <button onClick={() => setIsEditingName(true)} className={Styles.editBtn} title="Edit name">
                ✏️
              </button>
            </div>
          )}
        </div>
      </div>

      <div className={Styles.infoGroup}>
        <label htmlFor="role">Role</label>
        <input type="text" id="role" value={role} className={Styles.infoInput} placeholder="Enter your role" readOnly />
      </div>

      <div className={[Styles.infoGroup, Styles.fullWidth].join(" ")}>
        <label htmlFor="email">Email Address</label>
        <input
          type="email"
          id="email"
          value={email}
          className={Styles.infoInput}
          placeholder="Enter your email"
          readOnly
        />
      </div>

      <div className={[Styles.infoGroup, Styles.fullWidth].join(" ")}>
        <label htmlFor="phone">Phone Number</label>
        <div className={Styles.editableField}>
          {isEditingPhone ? (
            <div className={Styles.editMode}>
              <PhoneInput
                value={editPhone}
                onChange={setEditPhone}
                placeholder="Enter phone number"
                className={Styles.phoneInput}
                disabled={isLoading}
                defaultCountry="IN"
                international
                countryCallingCodeEditable={false}
              />
              <div className={Styles.editActions}>
                <button onClick={handleSavePhone} disabled={isLoading} className={Styles.saveBtn}>
                  Save
                </button>
                <button onClick={handleCancelPhone} disabled={isLoading} className={Styles.cancelBtn}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className={Styles.viewMode}>
              <input
                type="tel"
                value={contact?.phone ? `+${contact.country_code} ${contact.phone}` : ""}
                className={Styles.infoInput}
                placeholder="Add phone number for payment verification"
                readOnly
              />
              <button onClick={() => setIsEditingPhone(true)} className={Styles.editBtn} title="Edit phone number">
                ✏️
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PersonalInfo;
