import { combineSlices, configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import backendApi from "./api/backend";
import cmsApi from "./api/cms";
import authSlice from "./slices/auth";
import whatsappSlice from "./slices/whatsapp";
import filterSlice from "./slices/filter";
import globalErrorSlice from "./slices/global-error";
import { sentryReduxEnhancer } from "@services/sentry/tools";
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, SHORTLIST } from "@utils/constants";
import { logout } from "./actions";
import superadminSlice from "./slices/superadmin";
import organizationBreadcrumbSlice from "./slices/organization-breadcrumb";
import creditModalSlice from "./slices/credit";
import slackSlice from "./slices/slack";
import leadsSlice from "./slices/leads";
import extensionApi from "./api/extension";
import slackPlatformSlice from "./slices/slack-platform";
import leadSidebarSlice from "./slices/lead-sidebar";
import globalLoadingSlice from "./slices/global-loading";
import icpSlice from "./slices/icp";
import shortlistSlice from "./slices/shortlist";
import contactsSlice from "./slices/contacts";
import campaignAccountsSlice from "./slices/campaign-accounts";
import campaignExportSlice from "./slices/campaign-export";
import activeCampaignSlice from "./slices/active-campaign";
import smartBuilderCampaignsSlice from "./slices/smartbuilder-campaigns";
import campaignFilterSlice from "./slices/campaign/filter";
import activitiesSlice from "./slices/activities";
import globalStateSlice from "./slices/global-state";
import campaignConversationsSlice from "./slices/campaign-conversations";
import downtimeSlice from "./slices/downtime";
import templateNodeSlice from "./slices/template-node";
import sidebarSlice from "./slices/sidebar";
import uniboxDrawerSlice from "./slices/unibox-drawer";
import mutualConnectionsSlice from "./slices/mutual-connections";
import feedbackNudgeSlice from "./slices/feedback-nudge";

const rootReducer = combineSlices(
  backendApi,
  cmsApi,
  extensionApi,
  authSlice,
  whatsappSlice,
  filterSlice,
  globalErrorSlice,
  superadminSlice,
  organizationBreadcrumbSlice,
  slackSlice,
  creditModalSlice,
  slackPlatformSlice,
  leadSidebarSlice,
  { leadsSlice },
  globalLoadingSlice,
  { icpSlice },
  shortlistSlice,
  contactsSlice,
  { campaignAccountsSlice },
  { campaignExportSlice },
  activeCampaignSlice,
  { smartBuilderCampaignsSlice },
  campaignFilterSlice,
  activitiesSlice,
  globalStateSlice,
  { campaignConversationsSlice },
  downtimeSlice,
  templateNodeSlice,
  sidebarSlice,
  uniboxDrawerSlice,
  mutualConnectionsSlice,
  { feedbackNudge: feedbackNudgeSlice.reducer }
);

const resettableReducer = (state: Parameters<typeof rootReducer>[0], action: Parameters<typeof rootReducer>[1]) => {
  if (logout.match(action)) {
    return rootReducer(undefined, action);
  }
  return rootReducer(state, action);
};

const store = configureStore({
  preloadedState: {
    auth: {
      accessToken: localStorage.getItem(ACCESS_TOKEN_KEY) ?? undefined,
      refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY) ?? undefined,
    },
    shortlist: {
      shortlist: JSON.parse(localStorage.getItem(SHORTLIST) || "[]") as string[],
    },
  },
  reducer: resettableReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    })
      .concat(backendApi.middleware)
      .concat(cmsApi.middleware)
      .concat(extensionApi.middleware),
  enhancers: (getDefaultEnhancers) => getDefaultEnhancers().concat(sentryReduxEnhancer),
  devTools: process.env.NODE_ENV !== "production",
});

export type AppState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<AppState>();

export default store;
