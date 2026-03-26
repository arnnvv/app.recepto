import { useMemo, useRef, useState } from "react";
import Styles from "./index.module.scss";
import { useNavigate } from "react-router-dom";
import useClickOutside from "@hooks/use-click-outside";
import { useRequestContactMutation } from "@services/api";
// import AddIcon from "@assets/icons/new/add-gray.svg";
import { setActiveCampaign } from "@store/slices/active-campaign";
import { useGetCampaignListQuery } from "@services/api/backend/campaign";
import { useAppDispatch, useAppSelector } from "@store";
import { CampaignInfo } from "@app/types";
import { selectActiveCompany } from "@store/slices/superadmin";
import PersonAdd from "@assets/icons/lead/card/person-add.svg";
import { toast } from "react-hot-toast";
import { ChevronDown, ChevronUp, ExternalLink } from "lucide-react";
import { LeadActionEvent } from "@utils/constants/mixpanel-events";
import { track } from "@services/analytics/mixpanel";
import { incrementContacts } from "@store/slices/contacts";

// Custom success toast component with pricing link
const CreditDeductionSuccessToast = ({
  campaignName,
  onPricingClick,
  onDismiss,
}: {
  campaignName: string;
  credits: number;
  onPricingClick: () => void;
  onDismiss: () => void;
}) => {
  return (
    <div
      style={{
        background: "#ecfdf5",
        borderLeft: "6px solid #00cc99",
        borderRadius: "6px",
        padding: "12px 16px",
        display: "flex",
        alignItems: "flex-start",
        gap: "12px",
        boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
        maxWidth: "400px",
      }}
    >
      {/* Success Icon */}
      <div
        style={{
          background: "#00cc99",
          borderRadius: "50%",
          width: "32px",
          height: "32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <span style={{ color: "white", fontSize: "16px", fontWeight: "bold" }}>✓</span>
      </div>

      {/* Content */}
      <div style={{ flex: 1 }}>
        <h4
          style={{
            margin: "0 0 4px 0",
            fontSize: "16px",
            fontWeight: "600",
            color: "#111827",
          }}
        >
          Lead Added to {campaignName}
        </h4>
        <p
          style={{
            margin: "0 0 8px 0",
            fontSize: "14px",
            color: "#6b7280",
            lineHeight: "1.4",
          }}
        >
          Credits will be deducted post contact enrichment based on the play
        </p>

        {/* Pricing Link */}
        <button
          onClick={onPricingClick}
          style={{
            background: "none",
            border: "none",
            color: "#3b82f6",
            fontSize: "14px",
            fontWeight: "600",
            cursor: "pointer",
            padding: "0",
            display: "flex",
            alignItems: "center",
            gap: "4px",
            textDecoration: "underline",
          }}
        >
          View Pricing Breakdown
          <ExternalLink size={12} />
        </button>
      </div>

      {/* Close button */}
      <button
        onClick={onDismiss}
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          color: "#6b7280",
          fontSize: "18px",
          padding: "0",
          lineHeight: "1",
        }}
      ></button>
    </div>
  );
};

type UnlockButtonProps = {
  leadId: string;
  credits: number;
  source: "lead_card" | "lead_page" | "lead_sidebar";
  sendRequestContact: ReturnType<typeof useRequestContactMutation>[0];
  onClick?: () => void;
  position?: "top" | "bottom";
};

const UnlockButton = ({
  leadId,
  credits,
  source,
  sendRequestContact,
  onClick,
  position = "top",
}: UnlockButtonProps) => {
  const [showCampaignDropdown, setShowCampaignDropdown] = useState(false);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const activeCampaign = useAppSelector((state) => state.activeCampaign);
  const activeCompany = useAppSelector(selectActiveCompany);

  const { data: campaigns } = useGetCampaignListQuery(
    { companyId: activeCompany?.id || "" },
    {
      skip: !activeCompany?.id,
    }
  );

  const campaignsList = useMemo(() => {
    const manualCampaigns =
      campaigns
        ?.filter((campaign) => campaign.type === "manual")
        ?.map((campaign) => ({
          id: campaign.id,
          name: campaign.name,
        })) ?? [];

    if (manualCampaigns.length === 0) {
      manualCampaigns.push({
        id: "",
        name: "Manual Campaign",
      });
    }

    return manualCampaigns;
  }, [campaigns]);

  const handleRequestReceptoLead = async (campaign: CampaignInfo) => {
    // if (isRequestContactLoading) return;

    track(LeadActionEvent.UnlockButtonClicked, {
      leadId: leadId,
      credits: credits,
      company: activeCompany?.id,
      source: source,
    });

    await sendRequestContact({
      leadId,
      campaignId: campaign.id,
      campaignName: campaign.name,
    }).unwrap();

    dispatch(incrementContacts());

    // Show custom success toast with credit info and pricing link
    toast.custom(
      (t) => (
        <CreditDeductionSuccessToast
          campaignName={campaign.name || "Your Campaign"}
          credits={credits}
          onPricingClick={() => {
            toast.dismiss(t.id);
            navigate("/dashboard/pricing");
          }}
          onDismiss={() => toast.dismiss(t.id)}
        />
      ),
      {
        duration: 8000,
        position: "bottom-right",
      }
    );
  };

  // const handleCreateNewCampaign = () => {
  //   track(LeadActionEvent.LeadCardClicked, {
  //     leadId: leadId,
  //     company: activeCompany?.id,
  //     action: "create_new_campaign",
  //     source: source,
  //   });
  //   setShowCampaignDropdown(false);
  //   navigate("/dashboard/crm/campaign/create");
  // };

  const handleAddToCampaign = async (campaign: CampaignInfo) => {
    track(LeadActionEvent.LeadCardClicked, {
      leadId: leadId,
      company: activeCompany?.id,
      action: "add_to_campaign",
      campaignId: campaign.id,
      campaignName: campaign.name,
      source: source,
    });

    dispatch(setActiveCampaign(campaign));
    setShowCampaignDropdown(false);
    onClick?.();
    await handleRequestReceptoLead(campaign);
  };

  useClickOutside(() => {
    setShowCampaignDropdown(false);
  }, dropdownRef);

  return (
    <div className={Styles.unlockButtonContainer}>
      <div
        className={`${Styles.unlockButtonMainContainer} ${credits === 0 ? Styles.unlockButtonMainContainerFree : Styles.unlockButtonMainContainerPaid}`}
      >
        <div
          className={Styles.unlockButtonMain}
          onClick={async () => {
            if (!activeCampaign?.id) {
              setShowCampaignDropdown(true);
            } else {
              onClick?.();
              await handleRequestReceptoLead(activeCampaign as CampaignInfo);
            }
          }}
        >
          {credits > 0 && <img className={Styles.unlockButtonMainIcon} src={PersonAdd} alt="get-contact-details" />}
          <div className={`${Styles.unlockButtonMainText} ${credits === 0 ? Styles.unlockButtonMainTextFree : ""}`}>
            Qualify Lead
          </div>
        </div>

        <div
          className={Styles.unlockButtonMainIconContainer}
          onClick={() => setShowCampaignDropdown(!showCampaignDropdown)}
        >
          {showCampaignDropdown ? (
            <ChevronDown
              size={20}
              className={`${Styles.unlockButtonMainIconChevron} ${credits === 0 ? Styles.unlockButtonMainIconChevronFree : ""}`}
            />
          ) : (
            <ChevronUp
              size={20}
              className={`${Styles.unlockButtonMainIconChevron} ${credits === 0 ? Styles.unlockButtonMainIconChevronFree : ""}`}
            />
          )}
        </div>
      </div>

      {showCampaignDropdown && (
        <div
          className={`${Styles.unlockButtonDropdown} ${position === "bottom" ? Styles.unlockButtonDropdownBottom : ""}`}
          ref={dropdownRef}
        >
          {/* <button className={Styles.unlockButtonDropdownItem} onClick={handleCreateNewCampaign}>
            <span className={Styles.unlockButtonDropdownItemText}>
              <img src={AddIcon} alt="add" />
              Create new Campaign
            </span>
          </button> */}

          {campaignsList?.map((campaign) => (
            <button
              key={campaign.id}
              className={Styles.unlockButtonDropdownItem}
              onClick={() => {
                handleAddToCampaign(campaign);
              }}
            >
              <div className={Styles.unlockButtonDropdownItemContent}>
                <div
                  className={`${Styles.unlockButtonDropdownItemRadio} ${
                    campaign.id === activeCampaign?.id ? Styles.unlockButtonDropdownItemRadioChecked : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="campaign-selection"
                    checked={campaign.id === activeCampaign?.id}
                    className={Styles.unlockButtonDropdownItemRadioInput}
                    readOnly={true}
                  />
                  <div className={Styles.unlockButtonDropdownItemRadioCustom}></div>
                </div>
                <span className={Styles.unlockButtonDropdownItemText}>{campaign.name}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default UnlockButton;
