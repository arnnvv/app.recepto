import { useEffect } from "react";
import { AccountItem } from "./account-mapper";

interface UseAutoSelectSenderAccountProps {
  accounts: AccountItem[];
  selectedAccountId: string | null;
  setSelectedAccountId: (id: string | null) => void;
  isEmailMode: boolean;
  isLinkedInMode: boolean;
  connectionStatusByConfigId?: Record<string, boolean>;
  connectionStatusLoading?: boolean;
}

export const useAutoSelectSenderAccount = ({
  accounts,
  selectedAccountId,
  setSelectedAccountId,
  isEmailMode,
  isLinkedInMode,
  connectionStatusByConfigId,
  connectionStatusLoading = false,
}: UseAutoSelectSenderAccountProps) => {
  useEffect(() => {
    // Wait until we have accounts and we are not loading connection statuses
    if (!accounts.length || connectionStatusLoading) return;

    // If an account is already explicitly selected and it's valid for the current mode, do nothing
    if (selectedAccountId) {
      const selectedAccount = accounts.find((a) => a.id === selectedAccountId);
      if (selectedAccount) {
        if (isEmailMode && selectedAccount.hasEmail) return;
        if (isLinkedInMode && selectedAccount.hasLinkedIn) return;
      }
    }

    if (isEmailMode) {
      // Find the first account that has an email connected
      const defaultAcc = accounts.find((a) => a.hasEmail);
      if (defaultAcc) {
        setSelectedAccountId(defaultAcc.id);
      } else {
        setSelectedAccountId(null);
      }
    } else if (isLinkedInMode) {
      // Explicitly look for an account that has a verified 1st-degree connection
      if (connectionStatusByConfigId) {
        const connectedAcc = accounts.find((a) => a.hasLinkedIn && connectionStatusByConfigId[a.id] === true);
        if (connectedAcc) {
          setSelectedAccountId(connectedAcc.id);
          return;
        }
      }

      // Fallback to any account that has a LinkedIn profile attached
      const defaultAcc = accounts.find((a) => a.hasLinkedIn);
      if (defaultAcc) {
        setSelectedAccountId(defaultAcc.id);
      } else {
        setSelectedAccountId(null);
      }
    }
  }, [
    accounts,
    selectedAccountId,
    setSelectedAccountId,
    isEmailMode,
    isLinkedInMode,
    connectionStatusByConfigId,
    connectionStatusLoading,
  ]);
};
