import React, { useState } from "react";
import Switch from "@app/components/Switch";
import Styles from "./index.module.scss";
import { Info } from "lucide-react";
import { useFetchHubSpotStatusQuery } from "@services/api/backend/crm";
import FieldMappings from "../FieldMappings";
import HubspotPushIcon from "@/app/assets/icons/settings/hubspot-push.svg";

const PushConfiguration: React.FC = () => {
  const [pushEnabled, setPushEnabled] = useState(true);
  const [sourceField, setSourceField] = useState("Street Address");
  const [sourceValue, setSourceValue] = useState("Recepto");

  // Fetch HubSpot integration status
  useFetchHubSpotStatusQuery();

  return (
    <div className={Styles.container}>
      {/* Global Toggle Card */}
      <div className={Styles.globalCard}>
        <div className={Styles.cardHeader}>
          <div className={Styles.headerIcon}>
            <img src={HubspotPushIcon} alt="HubSpot Push" className={Styles.headerIconImage} />
          </div>
          <div className={Styles.headerContent}>
            <h3>Global Push Settings</h3>
            <p>Enable or disable automatic pushing of contacts to HubSpot</p>
          </div>
          <div className={Styles.headerAction}>
            <Switch checked={pushEnabled} onChange={setPushEnabled} />
          </div>
        </div>
      </div>

      {/* Field Mappings Section */}
      <div className={Styles.mappingsSection}>
        <FieldMappings />
      </div>

      {pushEnabled && (
        <div className={Styles.bottomConfig}>
          <div className={Styles.sourceConfigCard}>
            <div className={Styles.sourceHeader}>
              <Info size={18} className={Styles.infoIcon} />
              <h4>Source Tracking</h4>
            </div>

            <div className={Styles.inputsGrid}>
              <div className={Styles.inputGroup}>
                <label>Source Field</label>
                <select value={sourceField} onChange={(e) => setSourceField(e.target.value)}>
                  <option>Street Address</option>
                  <option>Description</option>
                </select>
              </div>

              <div className={Styles.inputGroup}>
                <label>Source Value (Tag)</label>
                <input
                  type="text"
                  value={sourceValue}
                  onChange={(e) => setSourceValue(e.target.value)}
                  placeholder="e.g. Created from Recepto"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PushConfiguration;
