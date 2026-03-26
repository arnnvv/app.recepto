import { RowSelectionState } from "@tanstack/react-table";
import { Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from "@components/Dialog";
import { ExportFileFormat, ExportOptions } from "@utils/constants/enums";
import {
  useExportCrmContactsMutation,
  useFetchHubSpotStatusQuery,
  usePushLeadsToHubSpotMutation,
} from "@services/api/backend/crm";
import { showToast } from "@components/CustomToast";
import LoadingIcons from "react-loading-icons";
import { Info } from "lucide-react";
import { CampaignAccount } from "@app/types";
import Styles from "./index.module.scss";
import { track } from "@services/analytics/mixpanel";
import { CampaignEvents } from "@utils/constants/mixpanel-events";
import HubspotIcon from "@assets/icons/new/hubspot.svg";

type Props = {
  allCampaignAccounts: CampaignAccount[];
  rowSelection: RowSelectionState;
  selectedLeadIds: string[]; // Changed from Set to Array
  onSelectFirstPage: () => void;
};

type ExportMode = ExportFileFormat | "hubspot";

const fileFormatOptions: { value: ExportFileFormat; label: string }[] = [
  { value: ExportFileFormat.CSV, label: "CSV" },
  { value: ExportFileFormat.XLSX, label: "XLSX" },
];

const CampaignExportFlow = (props: Props) => {
  const { allCampaignAccounts, selectedLeadIds, onSelectFirstPage } = props;

  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [exportMode, setExportMode] = useState<ExportMode>(ExportFileFormat.CSV);
  const [downloadType, setDownloadType] = useState<ExportOptions>(ExportOptions.ALL);
  const [exportCrmContacts, { isLoading: isExportLoading, isSuccess: isExportSuccess }] =
    useExportCrmContactsMutation();
  const [pushLeadsToHubSpot, { isLoading: isPushLoading, isSuccess: isPushSuccess, isError: isPushError }] =
    usePushLeadsToHubSpotMutation();
  const { data: hubSpotStatus } = useFetchHubSpotStatusQuery();

  const isHubSpotConnected = hubSpotStatus?.status === "active";

  const getCampaignContactMeta = (accounts: CampaignAccount[]) => {
    let totalContacts = 0;
    let emails = 0;
    let phones = 0;
    let linkedins = 0;

    accounts.forEach((account) => {
      if (account.cta_overview) {
        const ctaOverviewValues = Object.values(account.cta_overview);
        ctaOverviewValues.forEach((overview) => {
          emails += overview.emails || 0;
          phones += overview.phones || 0;
          linkedins += overview.linkedins || 0;
          totalContacts +=
            (overview.emails || 0) +
            (overview.phones || 0) +
            (overview.linkedins || 0) +
            (overview.twitters || 0) +
            (overview.slacks || 0);
        });
      }
    });

    return { totalContacts, emails, phones, linkedins };
  };

  const getTotalCampaignContacts = (account: CampaignAccount): number => {
    if (!account.cta_overview) return 0;

    const ctaOverviewValues = Object.values(account.cta_overview);
    return ctaOverviewValues.reduce((total, overview) => {
      return (
        total +
        (overview.emails || 0) +
        (overview.phones || 0) +
        (overview.linkedins || 0) +
        (overview.twitters || 0) +
        (overview.slacks || 0)
      );
    }, 0);
  };

  const selectedRowsData =
    !allCampaignAccounts || allCampaignAccounts.length === 0
      ? []
      : allCampaignAccounts.filter((account) => selectedLeadIds.includes(account.lead_id));

  const rowsWithContacts =
    allCampaignAccounts?.length === 0 ? [] : selectedRowsData.filter((row) => getTotalCampaignContacts(row) > 0);

  const contactMeta =
    rowsWithContacts.length === 0
      ? { totalContacts: 0, emails: 0, phones: 0, linkedins: 0 }
      : getCampaignContactMeta(rowsWithContacts);

  const selectedCount = selectedLeadIds.length;

  const downloadTypeOptionsWithCounts = [
    {
      value: ExportOptions.ALL,
      label: "Any Contact Type",
      count: contactMeta.totalContacts,
    },
    {
      value: ExportOptions.EMAILS,
      label: "With Emails",
      count: contactMeta.emails,
    },
    {
      value: ExportOptions.PHONES,
      label: "With Phones",
      count: contactMeta.phones,
    },
    {
      value: ExportOptions.LINKEDINS,
      label: "With Linkedin",
      count: contactMeta.linkedins,
    },
  ];

  const handleCloseExportModal = () => {
    setShowExportModal(false);
    track(CampaignEvents.CampaignExportCancelled, {
      selectedLeads: selectedLeadIds.length,
      leadsWithContacts: rowsWithContacts.length,
    });
  };

  const handleOpenExportModal = () => {
    if (selectedCount === 0) {
      onSelectFirstPage();
    }
    setShowExportModal(true);
    track(CampaignEvents.CampaignExportOpened, {
      selectedLeads: selectedLeadIds.length,
      leadsWithContacts: rowsWithContacts.length,
    });
  };

  const handleExportModeChange = (mode: ExportMode) => {
    setExportMode(mode);
    if (mode !== "hubspot") {
      track(CampaignEvents.CampaignExportFormatChanged, {
        previousFormat: exportMode,
        newFormat: mode,
      });
    }
  };

  const handleDownloadTypeChange = (type: ExportOptions) => {
    const previousType = downloadType;
    setDownloadType(type);
    track(CampaignEvents.CampaignExportTypeChanged, {
      previousType,
      newType: type,
    });
  };

  const handleExport = async () => {
    if (rowsWithContacts.length === 0) {
      showToast.error("No leads with available contacts found in your selection.", "Export Failed");
      return;
    }

    const filteredLeadIds = rowsWithContacts.map((row) => row.lead_id);

    if (exportMode === "hubspot") {
      pushLeadsToHubSpot({
        lead_ids: filteredLeadIds,
        cta_option: downloadType,
      });
      track(CampaignEvents.CampaignExportCompleted, {
        format: "hubspot",
        type: downloadType,
        count: filteredLeadIds.length,
      });
    } else {
      await exportCrmContacts({
        export_format: exportMode,
        cta_option: downloadType,
        lead_ids: filteredLeadIds,
      });
      track(CampaignEvents.CampaignExportCompleted, {
        format: exportMode,
        type: downloadType,
        count: filteredLeadIds.length,
      });
    }
  };

  useEffect(() => {
    if (isExportSuccess) {
      showToast.success("Export successful! Details will be sent to your email in 1-2 mins.", "Export Initiated");
      setShowExportModal(false);
      setExportMode(ExportFileFormat.CSV);
      setDownloadType(ExportOptions.ALL);
      track(CampaignEvents.CampaignExportCompleted, {
        status: "success",
      });
    }
  }, [isExportSuccess]);

  useEffect(() => {
    if (isPushSuccess) {
      showToast.success("Contacts pushed to HubSpot successfully.", "Push to HubSpot");
      setShowExportModal(false);
      setExportMode(ExportFileFormat.CSV);
      setDownloadType(ExportOptions.ALL);
    }
  }, [isPushSuccess]);

  useEffect(() => {
    if (isPushError) {
      showToast.error("Failed to push contacts to HubSpot. Please try again.", "Push to HubSpot Failed");
    }
  }, [isPushError]);

  useEffect(() => {
    if (!isHubSpotConnected && exportMode === "hubspot") {
      setExportMode(ExportFileFormat.CSV);
    }
  }, [isHubSpotConnected, exportMode]);

  const hubspotOptionClassName = [Styles.fileFormatOption, !isHubSpotConnected && Styles.fileFormatOptionDisabled]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <div className={Styles.campaignSelectViewContainer}>
        <div className={Styles.campaignSelectViewContainerActions}>
          <button
            className={Styles.campaignExportButton}
            onClick={handleOpenExportModal}
            disabled={allCampaignAccounts.length === 0}
            title="Export to CSV or push to HubSpot CRM"
          >
            <Upload size={22} className={Styles.campaignExportButtonIcon} aria-hidden />
            <span className={Styles.campaignExportButtonLabel}>
              <span className={Styles.campaignExportButtonText}>Export</span>
              <span className={Styles.campaignExportButtonHint}>CSV or CRM</span>
            </span>
            {selectedCount > 0 && <span className={Styles.campaignExportButtonCount}>{selectedCount}</span>}
          </button>
        </div>
      </div>
      <Dialog open={showExportModal} onOpenChange={(open) => !open && handleCloseExportModal()}>
        <DialogContent showCloseButton={true}>
          <DialogHeader>
            <DialogTitle icon={<Upload size={24} />}>
              Export Lead Contacts <span className={Styles.titleSelectedCount}>{rowsWithContacts.length} Selected</span>
            </DialogTitle>
          </DialogHeader>
          <DialogBody>
            <div className={Styles.campaignSelectViewExportModalBody}>
              <div className={Styles.exportInfoText}>
                <Info size={16} />
                <span>Only processed leads will be exported.</span>
              </div>

              <div className={Styles.campaignSelectViewExportModalBodyDownloadType}>
                <span className={Styles.downloadTypeTitle}>Download leads only with</span>
                <div className={Styles.campaignSelectViewExportModalBodyDownloadTypeOptions}>
                  {downloadTypeOptionsWithCounts.map((option) => (
                    <label key={option.value} className={Styles.downloadTypeOption}>
                      <input
                        type="radio"
                        name="download-type"
                        value={option.value}
                        checked={downloadType === option.value}
                        onChange={() => handleDownloadTypeChange(option.value)}
                      />
                      <span className={Styles.radioButton}></span>
                      <span className={Styles.optionLabel}>
                        {option.label}
                        <span> ({option.count})</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className={Styles.campaignSelectViewExportModalBodyFileFormat}>
                <span className={Styles.fileFormatTitle}>File Format</span>
                <div className={Styles.campaignSelectViewExportModalBodyFileFormatOptions}>
                  {fileFormatOptions.map((option) => (
                    <label key={option.value} className={Styles.fileFormatOption}>
                      <input
                        type="radio"
                        name="file-format"
                        value={option.value}
                        checked={exportMode === option.value}
                        onChange={() => handleExportModeChange(option.value)}
                      />
                      <span className={Styles.radioButton}></span>
                      <span className={Styles.optionLabel}>{option.label}</span>
                    </label>
                  ))}
                  <label
                    key="hubspot"
                    className={hubspotOptionClassName}
                    title={!isHubSpotConnected ? "Connect HubSpot in Settings to enable" : undefined}
                  >
                    <input
                      type="radio"
                      name="file-format"
                      value="hubspot"
                      checked={exportMode === "hubspot"}
                      onChange={() => isHubSpotConnected && handleExportModeChange("hubspot")}
                      disabled={!isHubSpotConnected}
                    />
                    <span className={Styles.radioButton}></span>
                    <img
                      className={Styles.fileFormatHubspotIcon}
                      src={HubspotIcon}
                      alt="HubSpot"
                      width={18}
                      height={18}
                    />
                    <span className={Styles.optionLabel}>Push to HubSpot</span>
                  </label>
                </div>
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <button className={Styles.campaignSelectViewExportModalActionsCancel} onClick={handleCloseExportModal}>
              Cancel
            </button>
            <button
              className={Styles.campaignSelectViewExportModalActionsSubmit}
              onClick={handleExport}
              disabled={
                (exportMode === "hubspot" ? isPushLoading : isExportLoading) ||
                rowsWithContacts.length === 0 ||
                (exportMode === "hubspot" && !isHubSpotConnected)
              }
            >
              {exportMode === "hubspot" ? (
                <>
                  {isPushLoading ? "Pushing..." : "Push to HubSpot"}
                  {isPushLoading && (
                    <LoadingIcons.TailSpin
                      className={Styles.optOutButtonPrimaryLoader}
                      stroke="#fff"
                      strokeWidth={3}
                      width={16}
                      height={16}
                    />
                  )}
                </>
              ) : (
                <>
                  {isExportLoading ? "Exporting..." : "Export"}
                  {isExportLoading && (
                    <LoadingIcons.TailSpin
                      className={Styles.optOutButtonPrimaryLoader}
                      stroke="#fff"
                      strokeWidth={3}
                      width={16}
                      height={16}
                    />
                  )}
                </>
              )}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CampaignExportFlow;
