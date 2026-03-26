import React, { useEffect, useRef, useState } from "react";
import Styles from "./index.module.scss";
import UpArrow from "@assets/icons/leadsidebar/up-arrow.svg";
import DownArrow from "@assets/icons/leadsidebar/down-arrow.svg";
import Expand from "@assets/icons/leadsidebar/expand.svg";
import CloseIcon from "@assets/icons/leadsidebar/close.svg";
import CopyIcon from "@assets/icons/leadsidebar/copy-link.svg";
import Tooltip from "@components/Tooltip";
import { useAppDispatch, useAppSelector } from "@store";
import { closeLeadSidebar } from "@store/slices/lead-sidebar";
import { useNavigate } from "react-router-dom";
import useCopyToClipboard from "@hooks/use-copy-to-clipboard";
import { useLeadsSideBarPage } from "@context/LeadsSideBarPage";
import EditIcon from "@assets/icons/new/edit-blue.svg";
import EditIconActive from "@assets/icons/new/edit-gray.svg";
import Adddetails from "./components/Adddetails";
import SidebarContent from "./components/SidebarContent";
import ArrowRightIcon from "@assets/icons/new/arrow-right.svg";
import { AddDetailsData } from "@app/types";
import TickIcon from "@assets/icons/new/tick-white.svg";
import { useAddLeadCtaMutation } from "@services/api/backend/infuse";
import { Loader } from "lucide-react";
import { generateRandomAlphanumeric } from "@utils/data-utils/random";
import CrmBanner from "@components/EnrichementStatusBanner";

const LeadSideBar: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const isLeadSideBarOpen = useAppSelector((state) => state.leadSidebar.isOpen);
  const activeLeadShortCode = useAppSelector((state) => state.leadSidebar.leadShortCode);
  const isSuperAdmin = useAppSelector((state) => state.superadmin.is_superadmin);

  const { leadSidebarRef } = useLeadsSideBarPage();

  const { pageUpRef, pageDownRef } = useLeadsSideBarPage();

  const { copyToClipboard } = useCopyToClipboard();
  const [copyActive, setCopyActive] = useState(false);
  const [isDraftMessageOpen, setDraftMessageOpen] = useState(false);
  const arrowTriggeredRef = useRef(false);

  useEffect(() => {
    const isFocusInEditable = (): boolean => {
      const el = document.activeElement;
      if (!el || !(el instanceof HTMLElement)) return false;
      const tag = el.tagName.toLowerCase();
      return tag === "input" || tag === "textarea" || el.isContentEditable;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      if (!isLeadSideBarOpen || isDraftMessageOpen || isFocusInEditable()) return;
      if (arrowTriggeredRef.current) return;

      arrowTriggeredRef.current = true;
      e.preventDefault();
      if (e.key === "ArrowUp") pageDownRef?.current?.();
      else pageUpRef?.current?.();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") arrowTriggeredRef.current = false;
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [isLeadSideBarOpen, isDraftMessageOpen, pageUpRef, pageDownRef]);

  const handleCopyContact = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setCopyActive(true);
    const domain = window.location.origin;
    const shareLink = `${domain}/dashboard/lead/${activeLeadShortCode}`;
    copyToClipboard(shareLink);
    const timeout = setTimeout(() => {
      setCopyActive(false);
      clearTimeout(timeout);
    }, 2000);
  };

  const [addDetailsMode, setAddDetailsMode] = useState<"base" | "add" | "preview">("base");

  const [addDetailsData, setAddDetailsData] = useState<AddDetailsData>({} as AddDetailsData);

  const [updateLeadCta, { isLoading: isUpdateCtaLoading, isSuccess: isUpdateCtaSuccess }] = useAddLeadCtaMutation();

  const handleSave = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const leadId = addDetailsData.leadDetails?.id;
    if (!leadId) return;

    addDetailsData.persona.forEach((persona) => {
      if (!persona.deleted && addDetailsData.organization[0].information) {
        if (persona.information.current_employment) {
          persona.information.current_employment.organization = addDetailsData.organization[0].information;
        } else {
          persona.information.current_employment = {
            organization: addDetailsData.organization[0].information,
            designation: null,
            department: null,
            level: null,
            location: null,
            start_date: null,
            end_date: null,
          };
        }
      }
      persona.information.source.enrichment_id = generateRandomAlphanumeric(20);
    });
    addDetailsData.organization.forEach((organization) => {
      organization.information.source.enrichment_id = generateRandomAlphanumeric(10);
    });

    updateLeadCta({
      leadId,
      cta: {
        persona: addDetailsData.persona,
        organization: addDetailsData.organization,
      },
      short_code: activeLeadShortCode ?? "",
    });
  };

  useEffect(() => {
    if (isUpdateCtaSuccess) {
      setAddDetailsMode("base");
    }
    if (!isLeadSideBarOpen) {
      setAddDetailsMode("base");
    }
  }, [isUpdateCtaSuccess, isLeadSideBarOpen]);

  return (
    <div
      className={[
        Styles.leadSideBarContainer,
        Styles[`leadSideBarContainer${isLeadSideBarOpen ? "Open" : "Close"}`],
      ].join(" ")}
      ref={leadSidebarRef}
    >
      <div className={Styles.leadSideBar}>
        {addDetailsMode === "base" && (
          <div className={Styles.leadSideBarHeader}>
            <div className={Styles.leadSideBarHeaderNav}>
              <div className={Styles.leadSideBarHeaderNavPageNavigation}>
                <Tooltip
                  content={<div className={Styles.leadSideBarHeaderActionsContent}>Page Up</div>}
                  placement="bottom"
                >
                  <div
                    className={Styles.leadSideBarHeaderNavUpArrow}
                    onClick={() => {
                      if (!isDraftMessageOpen) pageDownRef?.current?.();
                    }}
                  >
                    <img src={UpArrow} alt="up-arrow" className={Styles.leadSideBarHeaderNavUpArrowIcon} />
                  </div>
                </Tooltip>
                <Tooltip
                  content={<div className={Styles.leadSideBarHeaderActionsContent}>Page Down</div>}
                  placement="bottom"
                >
                  <div
                    className={Styles.leadSideBarHeaderNavDownArrow}
                    onClick={() => {
                      if (!isDraftMessageOpen) pageUpRef?.current?.();
                    }}
                  >
                    <img src={DownArrow} alt="down-arrow" className={Styles.leadSideBarHeaderNavDownArrowIcon} />
                  </div>
                </Tooltip>
              </div>

              <Tooltip
                content={
                  copyActive ? (
                    <div className={Styles.leadSideBarHeaderActionsContent}>Link Copied</div>
                  ) : (
                    <div className={Styles.leadSideBarHeaderActionsContent}>Copy Link</div>
                  )
                }
                placement="bottom"
              >
                <div className={Styles.leadSideBarHeaderNavIconContainer} onClick={handleCopyContact}>
                  <img src={CopyIcon} alt="copy" className={Styles.leadSideBarHeaderNavIcon} />
                </div>
              </Tooltip>
            </div>
            <div className={Styles.leadSideBarHeaderActions}>
              <Tooltip
                content={<div className={Styles.leadSideBarHeaderActionsContent}>Expand</div>}
                placement="bottom"
              >
                <div
                  className={Styles.leadSideBarHeaderNavIconContainer}
                  onClick={() => {
                    dispatch(closeLeadSidebar());
                    navigate(`/dashboard/lead/${activeLeadShortCode}`);
                  }}
                >
                  <img src={Expand} alt="expand" className={Styles.leadSideBarHeaderNavIcon} />
                </div>
              </Tooltip>
              <Tooltip
                content={<div className={Styles.leadSideBarHeaderActionsContent}>Collapse</div>}
                placement="bottom"
              >
                <div className={Styles.leadSideBarHeaderNavIconContainer} onClick={() => dispatch(closeLeadSidebar())}>
                  <img src={CloseIcon} alt="right-shift" className={Styles.leadSideBarHeaderNavIcon} />
                </div>
              </Tooltip>
            </div>
          </div>
        )}
        <div className={Styles.leadSideBarBody}>
          {/* Add Details button commented out
          {isSuperAdmin && addDetailsData.leadDetails?.is_contacted && (
            <div className={Styles.leadSideBarAddDetailsContainer}>
              <div
                className={[
                  Styles.leadSideBarAddDetails,
                  addDetailsMode === "add" || addDetailsMode === "preview" ? Styles.leadSideBarAddDetailsActive : "",
                ].join(" ")}
                onClick={() => {
                  setAddDetailsMode("add");
                }}
              >
                <img
                  className={Styles.leadSideBarAddDetailsIcon}
                  src={addDetailsMode === "add" || addDetailsMode === "preview" ? EditIconActive : EditIcon}
                  alt="edit"
                />
                <span
                  className={[
                    Styles.leadSideBarAddDetailsText,
                    addDetailsMode === "add" || addDetailsMode === "preview"
                      ? Styles.leadSideBarAddDetailsTextActive
                      : "",
                  ].join(" ")}
                >
                  {addDetailsMode === "add"
                    ? "Add Lead Details"
                    : addDetailsMode === "preview"
                      ? "Details Preview"
                      : "Add Details"}
                </span>
              </div>
              {addDetailsMode === "add" && (
                <CrmBanner text="Only replace the company if none of the details match with the correct CTA company" />
              )}

              {addDetailsMode === "preview" && (
                <CrmBanner text="Ensure all changes are saved before closing the sidebar. If necessary, return to edit or save the details to avoid losing any updates." />
              )}

              {addDetailsMode === "add" && (
                <Adddetails addDetailsData={addDetailsData} setAddDetailsData={setAddDetailsData} />
              )}
            </div>
          )}
          */}

          {(addDetailsMode === "base" || addDetailsMode === "preview") && (
            <SidebarContent
              setAddDetailsData={setAddDetailsData}
              addDetailsData={addDetailsData}
              addDetailsMode={addDetailsMode}
              isDraftMessageOpen={isDraftMessageOpen}
              onDraftMessageOpenChange={setDraftMessageOpen}
            />
          )}

          {addDetailsMode === "add" && (
            <div className={Styles.leadSideBarAddDetailsFooter}>
              <div
                className={Styles.leadSideBarAddDetailsFooterCancelButton}
                onClick={() => {
                  setAddDetailsMode("base");
                }}
              >
                Cancel
              </div>
              <div
                className={Styles.leadSideBarAddDetailsFooterNextButton}
                onClick={() => {
                  setAddDetailsMode("preview");
                  setAddDetailsData((prev) => ({
                    ...prev,
                    leadDetails: {
                      ...prev.leadDetails,
                      enrichment_type: "infuse",
                    },
                  }));
                }}
              >
                Next
                <img src={ArrowRightIcon} alt="arrow-right" />
              </div>
            </div>
          )}
          {addDetailsMode === "preview" && (
            <div className={Styles.leadSideBarAddDetailsPreview}>
              <div className={Styles.leadSideBarAddDetailsPreviewHeader}>
                <div className={Styles.leadSideBarAddDetailsPreviewHeaderTitle}>
                  Are you sure want to save these details ?
                </div>
                <div className={Styles.leadSideBarAddDetailsPreviewHeaderDesc}>
                  Please review all changes carefully before confirming, as they will be applied in real time
                  immediately and cannot be undone—ensure accuracy for key details like Company Details, Funding, Social
                  Links, and Contact Details.
                </div>
              </div>
              <div className={Styles.leadSideBarAddDetailsPreviewBtnContainer}>
                <div
                  className={Styles.leadSideBarAddDetailsPreviewBtnContainerCancelButton}
                  onClick={() => {
                    setAddDetailsMode("add");
                  }}
                >
                  Back
                </div>
                <button
                  className={Styles.leadSideBarAddDetailsPreviewBtnContainerSaveButton}
                  onClick={handleSave}
                  disabled={isUpdateCtaLoading}
                >
                  {isUpdateCtaLoading ? (
                    <Loader />
                  ) : (
                    <div className={Styles.leadSideBarAddDetailsPreviewBtnContainerSaveButtonContainer}>
                      <img
                        className={Styles.leadSideBarAddDetailsPreviewBtnContainerSaveButtonIcon}
                        src={TickIcon}
                        alt="tick"
                      />
                      <p>Save</p>
                    </div>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeadSideBar;
