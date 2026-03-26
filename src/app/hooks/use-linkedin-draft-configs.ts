import { useEffect, useMemo } from "react";
import { createSelector } from "@reduxjs/toolkit";
import { useAppDispatch, useAppSelector } from "@app/store";
import type { AppState } from "@app/store";
import outreachConfigApi from "@app/services/api/backend/outreach-config";
import linkedinOutreachApi from "@app/services/api/backend/linkedin-outreach";

const CONNECTION_NOTE_LIMIT_STANDARD = 200;
const CONNECTION_NOTE_LIMIT_PREMIUM = 300;

export type PremiumStatus = "standard" | "sales_navigator" | "premium";

export interface LinkedInDraftConfigState {
  connectionStatusByConfigId: Record<string, boolean>;
  connectionCheckFailedByConfigId: Record<string, boolean>;
  premiumStatusByConfigId: Record<string, PremiumStatus | undefined>;
  platformConnectedByConfigId: Record<string, boolean>;
  connectionNoteLimitByConfigId: Record<string, number>;
  inmailCreditsByConfigId: Record<string, number | undefined>;
  isLoading: boolean;
  connectionCheckFailed: boolean;
}

function getConnectionNoteLimit(premiumStatus: PremiumStatus | undefined): number {
  if (premiumStatus === "premium" || premiumStatus === "sales_navigator") {
    return CONNECTION_NOTE_LIMIT_PREMIUM;
  }
  return CONNECTION_NOTE_LIMIT_STANDARD;
}

const EMPTY_CONFIG_IDS: string[] = [];

const defaultSelectorResult = {
  connectionStatusByConfigId: {} as Record<string, boolean>,
  connectionCheckFailedByConfigId: {} as Record<string, boolean>,
  premiumStatusByConfigId: {} as Record<string, PremiumStatus | undefined>,
  platformConnectedByConfigId: {} as Record<string, boolean>,
  inmailCreditsByConfigId: {} as Record<string, number | undefined>,
  connectedConfigIds: [] as string[],
  isLoading: false,
  connectionCheckFailed: false,
};

const selectLinkedInDraftConfigs = createSelector(
  [
    (state: AppState) => state,
    (_s: AppState, configIds: string[]) => configIds.join(","),
    (_s: AppState, _c: string[], firstName: string) => firstName,
    (_s: AppState, _c: string[], _f: string, prospectLinkedInUsername: string | null) => prospectLinkedInUsername ?? "",
  ],
  (state, configIdsKey, firstName, prospectLinkedInUsername) => {
    if (!state) return defaultSelectorResult;
    try {
      const backendState = state as { backend?: unknown };
      if (backendState.backend == null) return defaultSelectorResult;
    } catch {
      return defaultSelectorResult;
    }

    const configIds = configIdsKey ? configIdsKey.split(",").filter(Boolean) : [];
    const connectionStatusByConfigId: Record<string, boolean> = {};
    const connectionCheckFailedByConfigId: Record<string, boolean> = {};
    const premiumStatusByConfigId: Record<string, PremiumStatus | undefined> = {};
    const platformConnectedByConfigId: Record<string, boolean> = {};
    const inmailCreditsByConfigId: Record<string, number | undefined> = {};
    const connectedConfigIds: string[] = [];
    let anyLoading = false;
    let anyUninitialized = false;
    let anyConnectionError = false;

    configIds.forEach((configId) => {
      const statusResult = outreachConfigApi.endpoints.fetchLinkedinStatus.select(configId)(state as never);
      if (statusResult.status === "pending") anyLoading = true;
      if (statusResult.status === "uninitialized") anyUninitialized = true;

      const statusLower = statusResult.data?.status ? String(statusResult.data.status).toLowerCase() : "";
      const isConnected = statusLower === "connected";
      platformConnectedByConfigId[configId] = isConnected;
      premiumStatusByConfigId[configId] = statusResult.data?.premium_status as PremiumStatus | undefined;
      const credits = statusResult.data?.inmail_credits;
      if (typeof credits === "number") inmailCreditsByConfigId[configId] = credits;
      if (isConnected) connectedConfigIds.push(configId);

      if (prospectLinkedInUsername && isConnected) {
        const connectionArg = {
          outreach_config_id: configId,
          FirstName: firstName,
          username: prospectLinkedInUsername,
        };
        const connectionResult = linkedinOutreachApi.endpoints.getLinkedInUserConnection.select(connectionArg)(
          state as never
        );
        if (connectionResult.status === "pending") anyLoading = true;
        if (connectionResult.status === "uninitialized") anyUninitialized = true;
        if (connectionResult.isError) {
          anyConnectionError = true;
          connectionCheckFailedByConfigId[configId] = true;
        } else {
          connectionStatusByConfigId[configId] = connectionResult.data?.connected === true;
        }
      }
    });

    return {
      connectionStatusByConfigId,
      connectionCheckFailedByConfigId,
      premiumStatusByConfigId,
      platformConnectedByConfigId,
      inmailCreditsByConfigId,
      connectedConfigIds,
      isLoading: anyLoading || (anyUninitialized && configIds.length > 0),
      connectionCheckFailed: anyConnectionError,
    };
  }
);

export function useLinkedInDraftConfigs(
  outreachConfigIds: string[] | undefined | null,
  prospectFirstName: string,
  prospectLinkedInUsername: string | null
): LinkedInDraftConfigState {
  const dispatch = useAppDispatch();
  const firstName = prospectFirstName.trim() || " ";
  const configIds = Array.isArray(outreachConfigIds) ? outreachConfigIds : EMPTY_CONFIG_IDS;

  useEffect(() => {
    configIds.forEach((configId) => {
      dispatch(outreachConfigApi.endpoints.fetchLinkedinStatus.initiate(configId));
    });
  }, [dispatch, configIds.join(",")]);

  const {
    connectionStatusByConfigId,
    connectionCheckFailedByConfigId,
    premiumStatusByConfigId,
    platformConnectedByConfigId,
    inmailCreditsByConfigId,
    connectedConfigIds,
    isLoading,
    connectionCheckFailed,
  } = useAppSelector((state) => selectLinkedInDraftConfigs(state, configIds, firstName, prospectLinkedInUsername));

  useEffect(() => {
    if (prospectLinkedInUsername == null || connectedConfigIds.length === 0) return;
    connectedConfigIds.forEach((configId) => {
      dispatch(
        linkedinOutreachApi.endpoints.getLinkedInUserConnection.initiate({
          outreach_config_id: configId,
          FirstName: firstName,
          username: prospectLinkedInUsername,
        })
      );
    });
  }, [dispatch, connectedConfigIds.join(","), firstName, prospectLinkedInUsername]);

  const connectionNoteLimitByConfigId = useMemo(() => {
    const out: Record<string, number> = {};
    configIds.forEach((id) => {
      out[id] = getConnectionNoteLimit(premiumStatusByConfigId[id]);
    });
    return out;
  }, [configIds.join(","), premiumStatusByConfigId]);

  return {
    connectionStatusByConfigId,
    connectionCheckFailedByConfigId,
    premiumStatusByConfigId,
    platformConnectedByConfigId,
    connectionNoteLimitByConfigId,
    inmailCreditsByConfigId,
    isLoading,
    connectionCheckFailed,
  };
}

export const REGULAR_MESSAGE_LIMIT = 8000;
export const INMAIL_SUBJECT_LIMIT = 200;
export const INMAIL_BODY_LIMIT = 1900;
export { CONNECTION_NOTE_LIMIT_STANDARD, CONNECTION_NOTE_LIMIT_PREMIUM };
