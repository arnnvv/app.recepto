import { Suspense, lazy, type ComponentType } from "react";
import { Navigate, RouteObject } from "react-router-dom";
import { sentryCreateBrowserRouter } from "@services/sentry/tools";
import { LeadsSideBarPageProvider } from "@context/LeadsSideBarPage";
import LottieLoader from "@components/LottieLoader";
import LoginPage from "@features/pages/Login";
import ProtectedListenerRouteLayout from "@features/layouts/ProtectedListenerRouteLayout";
import DashboardLayout from "@features/layouts/DashboardLayout";
import DashboardHomePage from "@features/pages/Dashboard/HomePage";
import ConfigurePage from "@features/pages/Dashboard/Configuration/ConfigurePage";
import AuthenticationLayout from "@features/layouts/AuthenticationLayout";
import CampaignList from "@features/pages/Dashboard/CampaignList";
import Analytics from "@features/pages/Dashboard/Analytics";
import { QualifiedLeads } from "@features/pages/Dashboard/QualifiedLead";
import OutreachBot from "@features/pages/Dashboard/OutreachBot";
import ManualTask from "@features/pages/Dashboard/ManualTask";
import Unibox from "@features/pages/Dashboard/Unibox";
import PlayLibrary from "@features/pages/Dashboard/PlayLibrary";
import { Settings } from "lucide-react";
import { SETTINGS_ROUTES } from "@utils/constants/settings-routes";

const PlatformLayout = lazy(() => import("@features/layouts/PlatformLayout"));
const Whatsapp = lazy(() => import("@features/pages/Platform/Whatsapp"));
const Slack = lazy(() => import("@features/pages/Platform/Slack"));
const WatchlistConfigPage = lazy(() => import("@features/pages/Dashboard/Configuration/WatchlistConfigPage"));
const LeadLink = lazy(() => import("@features/pages/Dashboard/HomePage/LeadLink"));
const GroupModifier = lazy(() => import("@features/pages/Dashboard/HomePage/components/Modifier"));
const PurchaseCredits = lazy(() => import("@features/pages/Dashboard/PurchaseCredits"));
const Watchlist = lazy(() => import("@features/pages/Dashboard/Watchlist"));
const Campaign = lazy(() => import("@features/pages/Dashboard/Campaign"));
const PricingDetails = lazy(() => import("@features/pages/Dashboard/PricingDetails"));
const Chat = lazy(() => import("@features/pages/Dashboard/Chat"));
const TasksPage = lazy(() => import("@features/pages/Dashboard/Tasks"));
const HubSpotCallback = lazy(() => import("@features/pages/OAuth/HubSpotCallback"));
const PersonaOnboarding = lazy(() => import("@features/pages/Onboarding/PersonaOnboarding"));
const InstanceOutboxViewRoute = lazy(
  () => import("@features/pages/Dashboard/OutreachBot/components/InstanceOutboxView/IntanceOutBoxViewRoute")
);
const PlayDetail = lazy(() => import("@features/pages/Dashboard/OutreachBot/PlayDetail"));
const NotFoundPage = lazy(() => import("@features/pages/Dashboard/NotFoundPage"));
const ExpandedLeadsQualification = lazy(
  () => import("@features/pages/Dashboard/Analytics/components/ExpandedLeadsQualification")
);
const ExpandedReachoutsResponse = lazy(
  () => import("@features/pages/Dashboard/Analytics/components/ExpandedReachoutsResponse")
);
const loadSettingsRouteGroup = () => import("./settingsRouteGroup");
const SettingsLayout = lazy(() => loadSettingsRouteGroup().then((module) => ({ default: module.SettingsLayout })));
const SettingsOverview = lazy(() => loadSettingsRouteGroup().then((module) => ({ default: module.SettingsOverview })));
const PersonalSettings = lazy(() => loadSettingsRouteGroup().then((module) => ({ default: module.PersonalSettings })));
const NotificationsSettings = lazy(() =>
  loadSettingsRouteGroup().then((module) => ({ default: module.NotificationsSettings }))
);
const SourcesSettings = lazy(() => loadSettingsRouteGroup().then((module) => ({ default: module.SourcesSettings })));
const OutreachAccounts = lazy(() => loadSettingsRouteGroup().then((module) => ({ default: module.OutreachAccounts })));
const ProfileDetail = lazy(() => loadSettingsRouteGroup().then((module) => ({ default: module.ProfileDetail })));
const TemplateConfig = lazy(() => loadSettingsRouteGroup().then((module) => ({ default: module.TemplateConfig })));
const BillingSettings = lazy(() => loadSettingsRouteGroup().then((module) => ({ default: module.BillingSettings })));
const TeamSettings = lazy(() => loadSettingsRouteGroup().then((module) => ({ default: module.TeamSettings })));
const HubspotConfig = lazy(() => loadSettingsRouteGroup().then((module) => ({ default: module.HubspotConfig })));
const CreditHistory = lazy(() => loadSettingsRouteGroup().then((module) => ({ default: module.CreditHistory })));
const Blacklist = lazy(() => loadSettingsRouteGroup().then((module) => ({ default: module.Blacklist })));

const RouteFallback = () => <LottieLoader containerHeight="40vh" />;

const suspenseElement = (Component: ComponentType) => (
  <Suspense fallback={<RouteFallback />}>
    <Component />
  </Suspense>
);

// populate a string handle to each route object which is same as path
// this is used later to create the full parameterized path
// can be used to determine the active state of navbars, sidebars etc
const populatePath = (route: RouteObject): RouteObject => {
  if (route.children) {
    route.children = route.children.map(populatePath);
  }
  route.handle = route.index ? "" : route.path;
  return route;
};

const getSettingsChildPath = (path: string) =>
  path === SETTINGS_ROUTES.ROOT ? SETTINGS_ROUTES.ROOT.slice(1) : path.replace(`${SETTINGS_ROUTES.ROOT}/`, "");

const routes: RouteObject[] = [
  {
    path: "/",
    element: <AuthenticationLayout />,
    children: [
      {
        path: "/login",
        element: <LoginPage />,
      },
    ],
  },
  {
    path: "/",
    element: <ProtectedListenerRouteLayout />,
    children: [
      { index: true, element: <Navigate to="/dashboard/" /> },
      {
        path: "platform",
        element: suspenseElement(PlatformLayout),
        children: [
          {
            index: true,
            element: <Navigate to="/platform/whatsapp" />,
          },
          {
            path: "whatsapp",
            element: suspenseElement(Whatsapp),
          },
          {
            path: "slack",
            element: suspenseElement(Slack),
          },
        ],
      },
      {
        path: "oauth",
        children: [
          {
            path: "crm/hubspot/callback",
            element: suspenseElement(HubSpotCallback),
          },
        ],
      },
      {
        path: getSettingsChildPath(SETTINGS_ROUTES.ROOT),
        element: suspenseElement(SettingsLayout),
        children: [
          {
            index: true,
            element: <Navigate to={SETTINGS_ROUTES.SOURCES} />,
          },
          {
            path: getSettingsChildPath(SETTINGS_ROUTES.OVERVIEW),
            element: suspenseElement(SettingsOverview),
          },
          {
            path: getSettingsChildPath(SETTINGS_ROUTES.PERSONAL),
            element: suspenseElement(PersonalSettings),
          },
          {
            path: getSettingsChildPath(SETTINGS_ROUTES.NOTIFICATIONS),
            element: suspenseElement(NotificationsSettings),
          },
          {
            path: getSettingsChildPath(SETTINGS_ROUTES.SOURCES),
            element: suspenseElement(SourcesSettings),
          },
          {
            path: getSettingsChildPath(SETTINGS_ROUTES.EMAIL_ACCOUNTS),
            element: <Navigate to={SETTINGS_ROUTES.OUTREACH_ACCOUNTS} replace />,
          },
          {
            path: getSettingsChildPath(SETTINGS_ROUTES.LINKEDIN_ACCOUNTS),
            element: <Navigate to={SETTINGS_ROUTES.OUTREACH_ACCOUNTS} replace />,
          },
          {
            path: getSettingsChildPath(SETTINGS_ROUTES.OUTREACH_ACCOUNTS),
            element: suspenseElement(OutreachAccounts),
          },
          {
            path: `${getSettingsChildPath(SETTINGS_ROUTES.OUTREACH_ACCOUNTS)}/:profileSlug`,
            element: suspenseElement(ProfileDetail),
          },
          {
            path: getSettingsChildPath(SETTINGS_ROUTES.TEMPLATE_CONFIG),
            element: suspenseElement(TemplateConfig),
          },
          {
            path: getSettingsChildPath(SETTINGS_ROUTES.BILLING),
            element: suspenseElement(BillingSettings),
          },
          {
            path: getSettingsChildPath(SETTINGS_ROUTES.TEAM),
            element: suspenseElement(TeamSettings),
          },
          {
            path: getSettingsChildPath(SETTINGS_ROUTES.HUBSPOT),
            element: suspenseElement(HubspotConfig),
          },
          {
            path: getSettingsChildPath(SETTINGS_ROUTES.USAGE),
            element: suspenseElement(CreditHistory),
          },
          {
            path: getSettingsChildPath(SETTINGS_ROUTES.BLACKLIST),
            element: suspenseElement(Blacklist),
          },
        ],
      },
      {
        path: "dashboard",
        element: (
          <LeadsSideBarPageProvider>
            <DashboardLayout />
          </LeadsSideBarPageProvider>
        ),
        children: [
          {
            path: "",
            element: <DashboardHomePage />,
            children: [
              {
                index: true,
                element: <QualifiedLeads />,
              },
            ],
          },
          {
            path: "lead/:id",
            element: suspenseElement(LeadLink),
          },

          {
            path: "crm",
            children: [
              {
                index: true,
                element: <CampaignList />,
              },
              {
                path: "campaign/:id",
                element: suspenseElement(Campaign),
              },
              {
                path: "campaign/create",
                element: suspenseElement(Chat),
              },
            ],
          },

          {
            path: "watchlist",
            element: suspenseElement(Watchlist),
          },
          {
            path: "outreach-bot",
            children: [
              {
                index: true,
                element: <OutreachBot />,
              },
              {
                path: "play/:playId",
                element: suspenseElement(PlayDetail),
              },
              {
                path: ":id",
                element: suspenseElement(InstanceOutboxViewRoute),
              },
            ],
          },
          {
            path: "manual-tasks",
            element: <ManualTask />,
          },
          {
            path: "purchase-credits",
            element: suspenseElement(PurchaseCredits),
          },
          {
            path: "settings-legacy",
            element: <Settings />,
          },

          {
            path: "configure",
            children: [
              {
                index: true,
                element: <ConfigurePage />,
              },
              {
                path: "personas",
                element: <ConfigurePage />,
              },
              {
                path: "watchlist",
                element: suspenseElement(WatchlistConfigPage),
              },
              // {
              //   path: "signals-triggers",
              //   element: <SignalsTriggersPage />,
              // },
            ],
          },
          {
            path: "pricing",
            element: suspenseElement(PricingDetails),
          },
          {
            path: "analytics",
            children: [
              { index: true, element: <Analytics /> },
              { path: "leads-expanded", element: suspenseElement(ExpandedLeadsQualification) },
              { path: "reachouts-expanded", element: suspenseElement(ExpandedReachoutsResponse) },
            ],
          },
          {
            path: "unibox",
            element: <Unibox />,
          },
          {
            path: "tasks",
            element: suspenseElement(TasksPage),
          },
          {
            path: "plays",
            element: <PlayLibrary />,
          },
          {
            path: ":platform",
            children: [
              {
                index: true,
                element: <Navigate to="/dashboard/" />,
              },
              {
                path: "modify",
                element: suspenseElement(GroupModifier),
              },
            ],
          },
          {
            path: "*",
            element: suspenseElement(NotFoundPage),
          },
        ],
      },
      {
        path: "onboarding",
        children: [
          {
            path: "persona",
            element: suspenseElement(PersonaOnboarding),
          },
        ],
      },
      {
        path: "*",
        element: suspenseElement(NotFoundPage),
      },
    ],
  },
];

const pathPopulatedRoutes = routes.map(populatePath);
const router = sentryCreateBrowserRouter(pathPopulatedRoutes);
export default router;
