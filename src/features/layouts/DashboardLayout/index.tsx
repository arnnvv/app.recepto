import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useFetchCompaniesQuery, useFetchUserQuery } from "@services/api";
import { UserRole } from "@utils/constants/enums";
import ReceptoCompleteIcon from "@assets/icons/new/recepto-complete.svg";
import Styles from "./index.module.scss";
import { selectActiveCompany, setActiveCompany, setIsSuperadmin } from "@store/slices/superadmin";
import DashboardNavBar from "./components/NavBar";
import DashboardSideBar from "./components/SideNavBar";
import { useAppDispatch, useAppSelector } from "@store";
import useScreenSize from "@hooks/screen-size";
import LeadSideBar from "@features/pages/LeadSideBar";
import useKeyPress from "@hooks/use-key-press";
import ChatbotWidget from "@features/pages/Dashboard/HomePage/components/ChatbotWidget";
import { setIsChatbotOpen } from "@store/slices/global-state";
import { track } from "@services/analytics/mixpanel";
import { SupportChatEvent } from "@utils/constants/mixpanel-events";
import OutboxDetailDrawer, { convertUniboxItemToOutboxContact } from "@components/OutboxDetailDrawer";
import { closeUniboxDrawer } from "@store/slices/unibox-drawer";

const DashboardLayout: React.FC = () => {
  const { data: user } = useFetchUserQuery();
  const dispatch = useAppDispatch();
  const { data: companies } = useFetchCompaniesQuery();
  const activeCompany = useAppSelector(selectActiveCompany);
  const { isMobile } = useScreenSize();
  const isChatbotOpen = useAppSelector((state) => state.globalState.isChatbotOpen);
  const uniboxDrawerItem = useAppSelector((state) => state.uniboxDrawer.activeItem);

  const location = useLocation();
  const isPlayLibraryPage = location.pathname.includes("/dashboard/plays");
  const isPlayCampaignPage = location.pathname.includes("/dashboard/outreach-bot/play/");

  const getActiveCompanyIndex = () => {
    return companies ? companies?.findIndex((company) => company.id === (activeCompany?.id ?? user?.company.id)) : 0;
  };

  useEffect(() => {
    if (user?.role === UserRole.SUPER_ADMIN) {
      dispatch(setIsSuperadmin(true));
    }
  }, [user]);

  useEffect(() => {
    let activeIndex = companies?.findIndex((company) => company.id === (activeCompany?.id ?? user?.company.id));
    if (activeIndex == null || activeIndex === -1) {
      activeIndex = 0;
    }
    dispatch(
      setActiveCompany({
        companies: companies ?? [],
        index: activeIndex,
      })
    );
  }, [companies]);

  useKeyPress("Shift + ArrowDown", () => {
    if (user?.role === UserRole.SUPER_ADMIN) {
      dispatch(
        setActiveCompany({
          index: getActiveCompanyIndex() + 1 < (companies?.length ?? 0) ? getActiveCompanyIndex() + 1 : 0,
          companies: companies ?? [],
        })
      );
    }
  });

  useKeyPress("Shift + ArrowUp", () => {
    if (user?.role === UserRole.SUPER_ADMIN) {
      dispatch(
        setActiveCompany({
          index: getActiveCompanyIndex() - 1 >= 0 ? getActiveCompanyIndex() - 1 : (companies?.length ?? 0) - 1,
          companies: companies ?? [],
        })
      );
    }
  });

  return (
    <div className={Styles.newDashboardLayout}>
      {!isPlayCampaignPage && <DashboardSideBar />}
      <div className={Styles.newDashboardLayoutBody}>
        {!isPlayLibraryPage && !isPlayCampaignPage && <DashboardNavBar />}
        {isMobile && (
          <div className={Styles.mobileNavbar}>
            <img className={Styles.dashboardNavBarLogo} src={ReceptoCompleteIcon} alt="recepto" />
          </div>
        )}
        <div className={Styles.newDashboardLayoutBodyContent}>
          <div className={`${Styles.newDashboardLayoutBodyContentOutlet}`}>
            <Outlet />
          </div>
        </div>
      </div>

      <LeadSideBar />

      <ChatbotWidget
        isOpen={isChatbotOpen}
        onClose={() => {
          dispatch(setIsChatbotOpen(false));
          track(SupportChatEvent.SupportChatClosed, {
            source: "sidebar_navbar",
          });
        }}
      />

      {uniboxDrawerItem && (
        <OutboxDetailDrawer
          contact={convertUniboxItemToOutboxContact(uniboxDrawerItem)}
          open={!!uniboxDrawerItem}
          onClose={() => dispatch(closeUniboxDrawer())}
          leadShortCode={uniboxDrawerItem.leadShortCode}
          threadId={uniboxDrawerItem.id}
        />
      )}
    </div>
  );
};

export default DashboardLayout;
