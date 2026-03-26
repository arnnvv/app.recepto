import { useRef, useState } from "react";
import Styles from "./index.module.scss";
import ImportIcon from "@assets/icons/new/import.svg";
import { BlocklistAccount, BlocklistAccountType } from "@app/types/model/base";
import { extractLinkedInUsername } from "@utils/data-utils/leads";
import { showToast } from "@components/CustomToast";
import ErrorIcon from "@assets/icons/new/error.svg";
import { linkedInCSVToJSON } from "@utils/data-utils/csv-to-json";
import { useAddBlocklistAccountMutation } from "@services/api/backend/blocklist-account";

type BlocklistActionsProps = {
  blocklistAccounts: BlocklistAccount[];
  setBlocklistAccounts: React.Dispatch<React.SetStateAction<BlocklistAccount[]>>;
  companyId: string;
};

const BlocklistActions = ({ blocklistAccounts, setBlocklistAccounts, companyId }: BlocklistActionsProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const [wrongLinkedinFormat, setWrongLinkedinFormat] = useState(false);
  const [accountType] = useState<BlocklistAccountType>(BlocklistAccountType.COMPETITOR);

  const [addBlocklistAccount] = useAddBlocklistAccountMutation();

  const extractDomainFromLinkedInUrl = (url: string): { name: string } | null => {
    try {
      const username = extractLinkedInUsername(url);
      if (!username) return null;

      const urlObj = new URL(url);
      const pathname = urlObj.pathname;

      if (pathname.startsWith("/company/")) {
        const companyName = username
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ");
        return {
          name: companyName,
        };
      } else if (pathname.startsWith("/in/")) {
        return {
          name: username
            .split("-")
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" "),
        };
      }

      return null;
    } catch {
      return null;
    }
  };

  const handleImportCSV = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const linkedInProfiles = await linkedInCSVToJSON(file);
      const newAccounts: BlocklistAccount[] = [];

      for (const profile of linkedInProfiles) {
        if (!profile.linkedin_url) continue;

        const extracted = extractDomainFromLinkedInUrl(profile.linkedin_url);
        if (extracted) {
          const existingAccount = blocklistAccounts.find((acc) => acc.name === extracted.name);
          if (!existingAccount) {
            // Use profile name from CSV if available, otherwise use extracted name
            const accountName = profile.name && profile.name.trim() ? profile.name.trim() : extracted.name;
            newAccounts.push({
              name: accountName,
              domain: "",
              industry: "",
              blocked_time: new Date().toISOString(),
              photo_url: profile.photo_url || "",
              linkedin_url: profile.linkedin_url || "",
              account_type: accountType,
              is_active: true,
            });
          }
        }
      }

      if (newAccounts.length > 0) {
        const updatedAccounts = [...blocklistAccounts, ...newAccounts];
        setBlocklistAccounts(updatedAccounts);
        showToast.success(`Imported ${newAccounts.length} account(s) successfully`, "Success", {
          position: "top-right",
        });
        // Auto-save only the newly imported accounts
        await handleSaveBlocklist(newAccounts);
      } else {
        showToast.warning("No valid accounts found in CSV", "Import Warning", {
          position: "top-right",
        });
      }
    } catch (_error) {
      showToast.error("Only LinkedIn connection export CSV is supported", "Format not supported", {
        duration: 8000,
        position: "top-right",
      });
    }
  };

  const handleAddUrl = async () => {
    if (!urlInputRef.current) return;

    const url = urlInputRef.current.value.trim();
    if (!url) return;

    const extracted = extractDomainFromLinkedInUrl(url);
    if (!extracted) {
      setWrongLinkedinFormat(true);
      return;
    }

    const existingAccount = blocklistAccounts.find((acc) => acc.name === extracted.name);
    if (existingAccount) {
      showToast.warning("This account is already in the blocklist", "Duplicate Account", {
        position: "top-right",
      });
      urlInputRef.current.value = "";
      setWrongLinkedinFormat(false);
      return;
    }

    const newAccount: BlocklistAccount = {
      name: extracted.name,
      domain: "",
      industry: "",
      blocked_time: new Date().toISOString(),
      photo_url: "",
      linkedin_url: url,
      account_type: accountType,
      is_active: true,
    };

    const updatedAccounts = [...blocklistAccounts, newAccount];
    setBlocklistAccounts(updatedAccounts);
    urlInputRef.current.value = "";
    setWrongLinkedinFormat(false);
    showToast.success("Account added to blocklist", "Success", {
      position: "top-right",
    });
    // Auto-save only the newly added account
    await handleSaveBlocklist([newAccount]);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleAddUrl();
    }
  };

  const handleSaveBlocklist = async (accountsToSave?: BlocklistAccount[]) => {
    const accounts = accountsToSave || blocklistAccounts;

    if (accounts.length === 0) {
      return;
    }

    const activeAccounts = accounts.filter((acc) => acc.is_active);
    if (activeAccounts.length === 0) {
      return;
    }

    try {
      const transformedAccounts = activeAccounts.map((account) => ({
        name: null,
        domain: null,
        industry: null,
        account_type: account.account_type,
        linkedin_url: account.linkedin_url || null,
      }));

      await addBlocklistAccount({
        blocklistAccounts: transformedAccounts,
        companyId: companyId,
      }).unwrap();
    } catch (_error) {
      showToast.error("Failed to save blocklist accounts", "Error", {
        position: "top-right",
      });
    }
  };

  return (
    <div className={Styles.blocklistActions}>
      <div className={Styles.blocklistActionsTopRow}>
        <div className={Styles.blocklistActionsInputGroup}>
          <input
            ref={urlInputRef}
            className={Styles.blocklistActionsInputGroupField}
            type="text"
            placeholder="Enter LinkedIn profile URL that you want to block"
            onKeyDown={handleKeyPress}
            onChange={() => setWrongLinkedinFormat(false)}
          />
          <button className={Styles.blocklistActionsInputGroupButton} onClick={handleAddUrl}>
            Add +
          </button>
        </div>
        <div className={Styles.blocklistActionsImportBtn} onClick={handleImportCSV}>
          <img className={Styles.blocklistActionsImportBtnIcon} src={ImportIcon} alt="Import Icon" />
          <span className={Styles.blocklistActionsImportBtnText}>Import CSV</span>
        </div>
      </div>
      {wrongLinkedinFormat && (
        <div className={Styles.blocklistActionsError}>
          <img className={Styles.blocklistActionsErrorIcon} src={ErrorIcon} alt="Error Icon" />
          <span className={Styles.blocklistActionsErrorText}>Please enter a valid LinkedIn Profile URL</span>
        </div>
      )}
      <input ref={fileInputRef} type="file" accept=".csv" onChange={handleFileSelect} style={{ display: "none" }} />
    </div>
  );
};

export default BlocklistActions;
