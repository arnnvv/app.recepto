import { useEffect, useMemo } from "react";
import { createSelector } from "@reduxjs/toolkit";
import { useAppDispatch, useAppSelector } from "@app/store";
import type { AppState } from "@app/store";
import outreachConfigApi from "@app/services/api/backend/outreach-config";

export interface EmailDraftConfigState {
  emailsByConfigId: Record<string, string[]>;
  platformConnectedByConfigId: Record<string, boolean>;
  isLoading: boolean;
  configsWithEmails: string[];
}

function getPlatformConnected(accounts: { status?: { sources?: Array<{ status?: string }> } }[]): boolean {
  return accounts.some((item) => {
    const sources = item?.status?.sources ?? [];
    return sources.length > 0 && sources.every((s) => s.status === "OK");
  });
}

const selectEmailDraftConfigs = createSelector(
  [(state: AppState) => state, (_state: AppState, configIds: string[]) => configIds.join(",")],
  (state, configIdsKey) => {
    const configIds = configIdsKey ? configIdsKey.split(",").filter(Boolean) : [];
    const emailsByConfigId: Record<string, string[]> = {};
    const platformConnectedByConfigId: Record<string, boolean> = {};
    let anyLoading = false;
    let anyUninitialized = false;

    configIds.forEach((configId) => {
      const accountsResult = outreachConfigApi.endpoints.fetchOutreachConfigAccounts.select(configId)(state as never);
      const statusResult = outreachConfigApi.endpoints.fetchEmailAccountStatus.select(configId)(state as never);

      if (accountsResult.status === "pending" || statusResult.status === "pending") anyLoading = true;
      if (accountsResult.status === "uninitialized" || statusResult.status === "uninitialized") anyUninitialized = true;

      const rawEmails = accountsResult.data?.emails ?? [];
      emailsByConfigId[configId] = rawEmails.map((e) => (typeof e === "string" ? e : e.email));
      const accounts = statusResult.data?.email_accounts ?? [];
      platformConnectedByConfigId[configId] = getPlatformConnected(accounts);
    });

    return {
      emailsByConfigId,
      platformConnectedByConfigId,
      isLoading: anyLoading || (anyUninitialized && configIds.length > 0),
    };
  }
);

export function useEmailDraftConfigs(outreachConfigIds: string[]): EmailDraftConfigState {
  const dispatch = useAppDispatch();

  useEffect(() => {
    outreachConfigIds.forEach((configId) => {
      dispatch(outreachConfigApi.endpoints.fetchOutreachConfigAccounts.initiate(configId));
      dispatch(outreachConfigApi.endpoints.fetchEmailAccountStatus.initiate(configId));
    });
  }, [dispatch, outreachConfigIds.join(",")]);

  const { emailsByConfigId, platformConnectedByConfigId, isLoading } = useAppSelector((state) =>
    selectEmailDraftConfigs(state, outreachConfigIds)
  );

  const configsWithEmails = useMemo(
    () => outreachConfigIds.filter((id) => (emailsByConfigId[id]?.length ?? 0) > 0),
    [outreachConfigIds, emailsByConfigId]
  );

  return {
    emailsByConfigId,
    platformConnectedByConfigId,
    isLoading,
    configsWithEmails,
  };
}
