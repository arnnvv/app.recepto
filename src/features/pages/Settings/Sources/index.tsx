import { useState } from "react";
import { useFetchUserQuery } from "@services/api";
import { Info, ExternalLink } from "lucide-react";
import SourcesList from "./components/SourcesList/index.tsx";
import IntegrationSidebar from "./components/IntegrationSidebar/index.tsx";
import IntegrationTabs from "./components/IntegrationTabs/index.tsx";
import IntegrationSearchBar from "./components/IntegrationSearchBar/index.tsx";
import { Platform } from "@utils/constants/enums";
import OptOutConfirmationDialog, { OptOutConfirmationDialogProps } from "@components/OptOut";
import Styles from "./index.module.scss";

type TabType = "All" | "Connected" | "Available";
type CategoryType = "All" | "Communication" | "Social Media" | "Email" | "CRM" | "Other";

const SourcesSettings = () => {
  useFetchUserQuery();
  const [showOptConfirmation, setShowOptConfirmation] = useState(false);
  const [optConfirmationData] = useState<OptOutConfirmationDialogProps["data"]>({
    platform: Platform.WHATSAPP,
    isOptIn: true,
  });

  const [activeTab, setActiveTab] = useState<TabType>("All");
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCapability, setSelectedCapability] = useState<string | null>(null);
  const [connectedCount, setConnectedCount] = useState(0);
  const [availableCount, setAvailableCount] = useState(0);
  const [allCount, setAllCount] = useState(0);
  const [capabilities, setCapabilities] = useState<string[]>([]);
  const [showRequestModal, setShowRequestModal] = useState(false);

  return (
    <div className={Styles.sourcesSettings}>
      <div className={Styles.pageHeader}>
        <div className={Styles.pageHeaderTop}>
          <div className={Styles.pageHeaderTitle}>
            <h1>Signals & Integrations</h1>
            <Info className={Styles.pageHeaderTitleIcon} size={20} />
          </div>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setShowRequestModal(true);
            }}
            className={Styles.pageHeaderLink}
          >
            Missing an integration? Let us know!
            <ExternalLink className={Styles.pageHeaderLinkIcon} size={14} />
          </a>
        </div>
        <p className={Styles.pageHeaderDescription}>
          Manage & enable new connections to activate automated lead generation, reachouts, and real-time alerts.
        </p>
      </div>

      <IntegrationTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
        connectedCount={connectedCount}
        availableCount={availableCount}
        allCount={allCount}
      />

      <div className={Styles.mainLayout}>
        <IntegrationSidebar selectedCategory={selectedCategory} onCategoryChange={setSelectedCategory} />

        <div className={Styles.mainContent}>
          <div className={Styles.contentHeader}>
            <IntegrationSearchBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCapability={selectedCapability}
              onCapabilityChange={setSelectedCapability}
              capabilities={capabilities}
            />
          </div>

          <div className={Styles.sourcesContainer}>
            <SourcesList
              showHeading={false}
              showCategories={true}
              maxItemsPerCategory={0}
              activeTab={activeTab}
              selectedCategory={selectedCategory}
              searchQuery={searchQuery}
              selectedCapability={selectedCapability}
              onCountsChange={({ connected, available, all }) => {
                setConnectedCount(connected);
                setAvailableCount(available);
                setAllCount(all);
              }}
              onCapabilitiesChange={setCapabilities}
              showRequestModal={showRequestModal}
              setShowRequestModal={setShowRequestModal}
            />
          </div>
        </div>
      </div>

      {showOptConfirmation && (
        <OptOutConfirmationDialog onClose={() => setShowOptConfirmation(false)} data={optConfirmationData} />
      )}
    </div>
  );
};

export default SourcesSettings;
