import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Settings2, Users, Play, Info } from "lucide-react";
import Button from "@app/components/Button";
import Styles from "./index.module.scss";
import AuthSettings from "./components/AuthSettings";
import PushConfiguration from "./components/SegmentPushSettings";
import ManageSegments from "./components/ManageSegments";
import ManageSequences from "./components/ManageSequences";
import HubspotIcon from "@/app/assets/icons/new/hubspot.svg";

const HubspotConfig: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"push" | "segments" | "sequences">("push");

  return (
    <div className={Styles.hubspotConfig}>
      <div className={Styles.pageHeader}>
        <div className={Styles.pageHeaderTop}>
          <div className={Styles.pageHeaderLeft}>
            <Button variant="whiteOutline" onClick={() => navigate(-1)} className={Styles.backButton} title="Go back">
              <ArrowLeft size={18} />
            </Button>
            <div className={Styles.pageHeaderTitle}>
              <img src={HubspotIcon} alt="HubSpot" className={Styles.pageHeaderLogo} />
              <h1>HubSpot Configuration</h1>
              <Info className={Styles.pageHeaderTitleIcon} size={20} />
            </div>
          </div>
          <AuthSettings />
        </div>
        <p className={Styles.pageHeaderDescription}>
          Configure your HubSpot integration to sync contacts, segments, and sequences. Manage field mappings, push
          settings, and automate your CRM workflows.
        </p>
      </div>

      <div className={Styles.tabsContainer}>
        <button
          className={`${Styles.tab} ${activeTab === "push" ? Styles.tabActive : ""}`}
          onClick={() => setActiveTab("push")}
        >
          <span className={Styles.tabLabel}>
            <Settings2 size={16} />
            Field Mappings & Push Settings
          </span>
        </button>
        <button
          className={`${Styles.tab} ${activeTab === "segments" ? Styles.tabActive : ""}`}
          onClick={() => setActiveTab("segments")}
        >
          <span className={Styles.tabLabel}>
            <Users size={16} />
            Manage Segments
          </span>
        </button>
        <button
          className={`${Styles.tab} ${activeTab === "sequences" ? Styles.tabActive : ""}`}
          onClick={() => setActiveTab("sequences")}
        >
          <span className={Styles.tabLabel}>
            <Play size={16} />
            Manage Sequences
          </span>
        </button>
      </div>

      <div className={Styles.tabContent}>
        {activeTab === "push" && <PushConfiguration />}
        {activeTab === "segments" && <ManageSegments />}
        {activeTab === "sequences" && <ManageSequences />}
      </div>
    </div>
  );
};

export default HubspotConfig;
