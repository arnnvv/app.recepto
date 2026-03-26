import { X } from "lucide-react";
import styles from "./index.module.scss";
import MediaInfoCard from "@components/MediaInfoCard";
import { useEffect, useRef, useState } from "react";
import ConfigurationDropdown from "../MultiselectDropdown";

type IdealCustomerPersonaProps = {
  icpIndustries: string[];
  setIcpIndustries: React.Dispatch<React.SetStateAction<string[]>>;
  allowedIcpIndustries: string[];
  icpFundingStages: string[];
  setIcpFundingStages: React.Dispatch<React.SetStateAction<string[]>>;
  allowedIcpFundingStages: string[];
  icpCompanySizes: string[];
  setIcpCompanySizes: React.Dispatch<React.SetStateAction<string[]>>;
  allowedIcpCompanySizes: string[];
  buyerRoles: string[];
  setBuyerRoles: React.Dispatch<React.SetStateAction<string[]>>;
  allowedBuyerRoles: string[];
};

const IdealCustomerPersona = (props: IdealCustomerPersonaProps) => {
  const clickOutsideRef = useRef<HTMLDivElement>(null);
  const [mediaInfoCardOpen, setMediaInfoCardOpen] = useState(false);
  const [isMediaCardClicked, setIsMediaCardClicked] = useState(false);
  const [isMediaInfocardLeaving, setIsMediaInfocardLeaving] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (clickOutsideRef.current && !clickOutsideRef.current.contains(event.target as Node)) {
        setMediaInfoCardOpen(false);
        setIsMediaCardClicked(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (isMediaInfocardLeaving) {
      const timer = setTimeout(() => {
        setMediaInfoCardOpen(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isMediaInfocardLeaving]);

  const {
    icpIndustries: selectedIcpIndustries,
    setIcpIndustries: setSelectedIcpIndustries,
    allowedIcpIndustries,
    icpFundingStages: selectedIcpFundingStages,
    allowedIcpFundingStages,
    setIcpFundingStages: setSelectedIcpFundingStages,
    icpCompanySizes: selectedIcpCompanySizes,
    allowedIcpCompanySizes,
    setIcpCompanySizes: setSelectedIcpCompanySizes,
    buyerRoles: selectedBuyerRoles,
    setBuyerRoles: setSelectedBuyerRoles,
    allowedBuyerRoles,
  } = props;

  const addIcpIndustries = (industry: string) => {
    setSelectedIcpIndustries((prev) => [...prev, industry]);
  };

  const removeIcpIndustry = (industryToRemove: string) => {
    setSelectedIcpIndustries((prev) => prev.filter((industry) => industry !== industryToRemove));
  };

  const availableIcpIndustries = allowedIcpIndustries.filter((industry) => !selectedIcpIndustries.includes(industry));

  const addIcpFunding = (funding: string) => {
    setSelectedIcpFundingStages((prev) => [...prev, funding]);
  };

  const removeIcpFunding = (fundingToRemove: string) => {
    setSelectedIcpFundingStages((prev) => prev.filter((funding) => funding !== fundingToRemove));
  };

  const availableIcpFunding = allowedIcpFundingStages.filter((funding) => !selectedIcpFundingStages.includes(funding));

  const addIcpCompanySize = (companySize: string) => {
    setSelectedIcpCompanySizes((prev) => [...prev, companySize]);
  };

  const removeIcpCompanySize = (companySizeToRemove: string) => {
    setSelectedIcpCompanySizes((prev) => prev.filter((companySize) => companySize !== companySizeToRemove));
  };

  const availableIcpCompanySize = allowedIcpCompanySizes.filter(
    (companySize) => !selectedIcpCompanySizes.includes(companySize)
  );

  const addBuyerRole = (buyerRole: string) => {
    setSelectedBuyerRoles((prev) => [...prev, buyerRole]);
  };

  const removeBuyerRole = (buyerRoleToRemove: string) => {
    setSelectedBuyerRoles((prev) => prev.filter((buyerRole) => buyerRole !== buyerRoleToRemove));
  };

  const availableBuyerRoles = allowedBuyerRoles.filter((buyerRole) => !selectedBuyerRoles.includes(buyerRole));

  return (
    <div className={styles.icp}>
      <div className={styles.icpHeader}>
        <div className={styles.icpHeaderTitleContainer}>
          <h3 className={styles.icpHeaderTitle}>Ideal Customer Profile</h3>
          {!isMediaCardClicked && (
            <span
              className={styles.icpHeaderIcon}
              onClick={() => {
                setIsMediaCardClicked(true);
                setIsMediaInfocardLeaving(false);
              }}
              onMouseEnter={() => {
                setMediaInfoCardOpen(true);
                setIsMediaInfocardLeaving(false);
              }}
              onMouseLeave={() => setIsMediaInfocardLeaving(true)}
            >
              What does it mean ?
            </span>
          )}
        </div>

        {(isMediaCardClicked || mediaInfoCardOpen) && (
          <div ref={clickOutsideRef} className={styles.icpHeaderDescriptionContainer}>
            <MediaInfoCard
              isClicked={setIsMediaInfocardLeaving}
              className={isMediaInfocardLeaving ? "leave" : ""}
              youtubeUrl="https://www.youtube.com/embed/zDhIRn5SzU0"
              title="What is an Ideal Customer Profile (ICP)?"
              description="It's a detailed description of the type of company or customer that is the best fit for a product or service. By defining an ICP, businesses can better target their marketing and sales efforts to reach the most valuable prospects, leading to improved customer acquisition and retention."
            />
          </div>
        )}
      </div>

      <div className={styles.icpContent}>
        <div>
          <div>
            <p className={styles.icpContentDescription}>ICP Funding Stages</p>
            <p className={styles.icpContentSubtitle}>Select funding stages that match your ideal customers.</p>
          </div>

          <ConfigurationDropdown
            availableOptions={availableIcpFunding}
            addOption={addIcpFunding}
            hint="Multi-Select Funding Stages"
            addButtonText="Please enter a valid funding stage"
          />
          {selectedIcpFundingStages.length > 0 && (
            <div className={styles.icpContentList}>
              {selectedIcpFundingStages.map((trigger) => (
                <span key={trigger} className={styles.icpContentListTag}>
                  {trigger}
                  <button onClick={() => removeIcpFunding(trigger)} className={styles.icpContentListTagRemove}>
                    <X size={10} strokeWidth={3} className="cross-icon" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <div>
            <p className={styles.icpContentDescription}>ICP Company Size</p>
            <p className={styles.icpContentSubtitle}>Select employee count ranges for your target companies.</p>
          </div>

          <ConfigurationDropdown
            availableOptions={availableIcpCompanySize}
            addOption={addIcpCompanySize}
            hint="Multi-Select Company Size"
            addButtonText="Please enter a valid company size"
          />
          {selectedIcpCompanySizes.length > 0 && (
            <div className={styles.icpContentList}>
              {selectedIcpCompanySizes.map((trigger) => (
                <span key={trigger} className={styles.icpContentListTag}>
                  {trigger}
                  <button onClick={() => removeIcpCompanySize(trigger)} className={styles.icpContentListTagRemove}>
                    <X size={10} strokeWidth={3} className="cross-icon" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className={styles.icpContentDescription}>What Industries do you sell to?</p>
          <p className={styles.icpContentSubtitle}>Select industries that match your ideal customers.</p>

          <ConfigurationDropdown
            availableOptions={availableIcpIndustries}
            addOption={addIcpIndustries}
            hint="Add your Industries"
            addBtn={true}
            addButtonText="No matching industry found. Add custom industry"
          />
          {selectedIcpIndustries.length > 0 && (
            <div className={styles.icpContentList}>
              {selectedIcpIndustries.map((industry) => (
                <span key={industry} className={styles.icpContentListTag}>
                  {industry}
                  <button onClick={() => removeIcpIndustry(industry)} className={styles.icpContentListTagRemove}>
                    <X size={10} strokeWidth={3} className="cross-icon" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className={styles.icpContentDescription}>Add your ICP decision maker's designation/role.</p>
          <p className={styles.icpContentSubtitle}>
            Press "Add" or Enter key to add multiple roles. Each role helps us curate potential leads.
          </p>

          <ConfigurationDropdown
            availableOptions={availableBuyerRoles}
            addOption={addBuyerRole}
            hint="Add Your Decision Makers"
            addBtn={true}
          />
          {selectedBuyerRoles.length > 0 && (
            <div className={styles.icpContentList}>
              {selectedBuyerRoles.map((buyerRole) => (
                <span key={buyerRole} className={styles.icpContentListTag}>
                  {buyerRole}
                  <button onClick={() => removeBuyerRole(buyerRole)} className={styles.icpContentListTagRemove}>
                    <X size={10} strokeWidth={3} className="cross-icon" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default IdealCustomerPersona;
