import { useEffect, useState } from "react";
import { useAppSelector } from "@store";
import Styles from "./index.module.scss";
import { PlatformStatus } from "@utils/constants/enums";
import { selectWhatsappStatus } from "@store/slices/whatsapp";
import { Outlet, useNavigate } from "react-router-dom";
import PlatformBanner from "./components/Banner";
import { selectActiveCompany } from "@store/slices/superadmin";
import { useFetchActiveCreditsQuery, useFetchActivePlanQuery, usePingExtensionQuery } from "@services/api";
import { ExtensionGenericErrorCode } from "@app/types";
import { getLatestExpiringCredits, getPlanExhausted } from "@utils/data-utils/credits";
import { SlackState } from "@store/slices/slack";

const DashboardHomePage: React.FC = () => {
  const navigate = useNavigate();
  const [slackChannelInactive, setSlackChannelInactive] = useState<boolean>(false);
  const activeCompany = useAppSelector(selectActiveCompany);
  const whatsappStatus = useAppSelector(selectWhatsappStatus);
  const slackChannels = useAppSelector((state) => state.slack);
  const { isLoading: isExtensionLoading, isError: isExtensionError, error: extensionError } = usePingExtensionQuery();
  const { data: activeCompanyCredits } = useFetchActiveCreditsQuery(
    {
      companyId: activeCompany?.id,
    },
    { skip: !activeCompany?.id }
  );
  const { data: plan } = useFetchActivePlanQuery({ companyId: activeCompany?.id });

  const isPlanCreditLow =
    plan && plan.remaining_credits !== undefined ? getPlanExhausted(plan.remaining_credits, plan.type) : false;

  useEffect(() => {
    slackChannels.forEach((element: SlackState) => {
      if (element.state === PlatformStatus.INACTIVE) setSlackChannelInactive(true);
    });
  }, [slackChannels]);

  const [slackPopupOpen, setSlackPopupOpen] = useState(true);
  const [whatsappPopupOpen, setWhatsappPopupOpen] = useState(true);
  const { amount: latestCreditExpiringAmount, day: latestCreditExpiringDay } = getLatestExpiringCredits(
    activeCompanyCredits?.credit_entries
  );

  const renderPriorityBanner = () => {
    // Priority 1: Low credits banner
    if (isPlanCreditLow && plan) {
      return (
        <PlatformBanner
          title="Your Credits Are Running Low!"
          localStorageKey={"low-credits-banner-" + activeCompany?.id}
          description={`You have ${plan?.remaining_credits} credits remaining on your plan. Top up now to continue generating leads without interruption.`}
          handleClick={() => navigate("/dashboard/purchase-credits")}
          buttonText={"Add Credits"}
          secondaryButtonText={"Renew Plan"}
          handleSecondaryClick={() => navigate("/dashboard/pricing")}
          onClose={() => {}}
        />
      );
    }

    // Priority 2: Credit expiring soon banner
    if (latestCreditExpiringAmount > 0 && latestCreditExpiringDay < 5) {
      return (
        <PlatformBanner
          title={`${latestCreditExpiringAmount} Paid Credits will expire in the next ${latestCreditExpiringDay} days.`}
          localStorageKey={"credit-expiry-banner-" + activeCompany?.id}
          description="Please ensure you use all the credits before the validity period ends."
          handleClick={() => navigate("/settings/usage")}
          buttonText={"See History"}
          onClose={() => {}}
        />
      );
    }

    if (
      !isExtensionLoading &&
      isExtensionError &&
      extensionError === ExtensionGenericErrorCode.UNAVAILABLE &&
      slackChannelInactive &&
      slackPopupOpen
    ) {
      return (
        <PlatformBanner
          title="Recepto Extension Not Installed"
          description="You're missing potential leads. Install extension to start capturing leads from your workspace."
          handleClick={() => navigate("/platform/slack")}
          buttonText={"Install Now"}
          onClose={() => setSlackPopupOpen(false)}
        />
      );
    }

    if (whatsappStatus === PlatformStatus.INACTIVE && whatsappPopupOpen) {
      return (
        <PlatformBanner
          title="Activate Whatsapp Receptor"
          description="Start generating leads by leveraging your team's whatsapp network"
          handleClick={() => navigate("/platform/whatsapp")}
          buttonText={"Activate Now"}
          onClose={() => setWhatsappPopupOpen(false)}
        />
      );
    }

    return null;
  };

  return (
    <div className={Styles.dashboardHomePage}>
      <div className={Styles.dashboardHomePageBody}>
        <div className={Styles.dashboardHomePageBodyContent}>
          <div className={Styles.dashboardHomePageBodyContentPriorityBanners}>{renderPriorityBanner()}</div>
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default DashboardHomePage;
