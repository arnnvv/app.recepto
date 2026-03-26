import React, { useRef, useState } from "react";
import Styles from "./index.module.scss";
import CompanyIcon from "@assets/icons/new/company-icon.svg";
import ReachMethod from "./components/ReachMethod";
import LocationIcon from "@assets/icons/new/location-gray.svg";
import GroupIcon from "@assets/icons/new/group-gray.svg";
import FundingIcon from "@assets/icons/new/money-bag.svg";
import AddProfile from "./components/AddProfile";
import SearchDropdownMenu from "@app/components/SearchDropdownMenu";
import { AddDetailsData } from "@app/types";
import { Countries, EmptyCompanyDetails, FundingStage } from "@utils/constants/data";
import useClickoutside from "@hooks/use-click-outside";
import { deepClone } from "@utils/data-utils/copy";
import { generateRandomAlphanumeric } from "@utils/data-utils/random";
import { parse } from "tldts";

type AdddetailsProps = {
  addDetailsData: AddDetailsData | undefined;
  setAddDetailsData: (data: AddDetailsData | ((prev: AddDetailsData) => AddDetailsData)) => void;
};
const Adddetails: React.FC<AdddetailsProps> = ({ addDetailsData, setAddDetailsData }) => {
  const [countrySearchTerm, setCountrySearchTerm] = useState("");
  const [fundingSearchTerm, setFundingSearchTerm] = useState("");
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [isFundingOpen, setIsFundingOpen] = useState(false);
  const countryInputRef = useRef<HTMLInputElement>(null);
  const [isCountrySelected, setIsCountrySelected] = useState(true);
  const fundingInputRef = useRef<HTMLInputElement>(null);
  const [isFundingSelected, setIsFundingSelected] = useState(false);
  const countryRef = useRef<HTMLDivElement>(null);
  const fundingRef = useRef<HTMLDivElement>(null);

  useClickoutside(() => {
    if (!isCountrySelected) {
      countryInputRef.current!.value = "";
    }
    setIsCountryOpen(false);
  }, countryInputRef);

  useClickoutside(() => {
    if (!isFundingSelected) {
      fundingInputRef.current!.value = "";
    }
    setIsFundingOpen(false);
  }, fundingInputRef);

  const [isWrongCompanyDetailsClick, setIsWrongCompanyDetailsClick] = useState(true);

  return (
    <div className={Styles.addDetailsContainer}>
      {isWrongCompanyDetailsClick ? (
        <div
          className={Styles.wrongCompanyDetailsButton}
          onClick={() => {
            setIsWrongCompanyDetailsClick(false);
            setAddDetailsData((prev) => {
              const updatedAddDetails = deepClone(prev);
              updatedAddDetails.organization[0].deleted = true;
              updatedAddDetails.organization[0].verified = true;
              const newOrganization = deepClone(EmptyCompanyDetails);
              updatedAddDetails.organization.unshift({
                information: {
                  ...newOrganization,
                  source: {
                    type: "enrichment",
                    platform: "recepto-webApp",
                    method: "manual",
                    used: [],
                    enrichment_id: generateRandomAlphanumeric(20),
                  },
                },
                deleted: false,
                recommended: false,
                verified: true,
              });
              return updatedAddDetails;
            });
          }}
        >
          <button className={Styles.button}>Wrong Company ?</button>
        </div>
      ) : (
        <div
          className={Styles.wrongCompanyDetailsButton}
          onClick={() => {
            setIsWrongCompanyDetailsClick(true);
            setAddDetailsData((prev) => {
              const updatedAddDetails = deepClone(prev);
              updatedAddDetails.organization.shift();
              return updatedAddDetails;
            });
          }}
        >
          <button className={Styles.button}>Undo</button>
        </div>
      )}

      <div className={Styles.formGroup}>
        <label>Company Name</label>
        <div className={Styles.container}>
          <img className={Styles.icon} src={CompanyIcon} alt="company" />
          <input
            className={Styles.input}
            type="text"
            name="companyName"
            value={addDetailsData?.organization[0]?.information?.name || ""}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setAddDetailsData((prev) => {
                const updatedAddDetails = deepClone(prev);
                updatedAddDetails.organization[0].information.name = e.target.value;
                updatedAddDetails.organization[0].verified = true;
                return updatedAddDetails;
              });
            }}
          />
        </div>
      </div>

      <div className={Styles.formGroup}>
        <label>Company Website Domain</label>
        <div className={Styles.container}>
          <img className={Styles.icon} src={CompanyIcon} alt="company" />
          <input
            className={Styles.input}
            type="text"
            name="companyWebsiteDomain"
            defaultValue={addDetailsData?.organization[0]?.information?.contact?.website_domain || ""}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              setAddDetailsData((prev) => {
                const updatedAddDetails = deepClone(prev);
                if (updatedAddDetails.organization[0].information.contact?.website_domain) {
                  updatedAddDetails.organization[0].information.contact.website_domain =
                    parse(e.target.value).domain || null;
                } else {
                  updatedAddDetails.organization[0].information.contact = {
                    ...updatedAddDetails.organization[0].information.contact,
                    website_domain: parse(e.target.value).domain || null,
                  };
                }
                updatedAddDetails.organization[0].verified = true;
                return updatedAddDetails;
              });
            }}
          />
        </div>
      </div>

      <div className={Styles.formGroup}>
        <label>Industry</label>
        <input
          type="text"
          name="industry"
          value={addDetailsData?.organization[0]?.information?.industries?.[0] || ""}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            if (addDetailsData?.organization[0]?.information) {
              setAddDetailsData((prev) => {
                const updatedAddDetails = deepClone(prev);
                updatedAddDetails.organization[0].information.industries = [e.target.value];
                updatedAddDetails.organization[0].verified = true;
                return updatedAddDetails;
              });
            }
          }}
        />
      </div>
      <div className={Styles.rowGroup}>
        <div className={Styles.formGroup}>
          <label>Country</label>

          <div className={Styles.container} ref={countryRef}>
            <img className={Styles.icon} src={LocationIcon} alt="location" />
            <input
              ref={countryInputRef}
              className={Styles.input}
              type="text"
              name="country"
              defaultValue={addDetailsData?.organization[0]?.information?.headquarter_location?.country || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                setCountrySearchTerm(e.target.value);
                setIsCountrySelected(false);
              }}
              onClick={() => {
                setIsCountryOpen(true);
              }}
            />

            <SearchDropdownMenu
              content={Countries}
              searchTerm={countrySearchTerm}
              isSearchOpen={isCountryOpen}
              setIsSearchOpen={setIsCountryOpen}
              setIsSelected={setIsCountrySelected}
              setSearchTerm={(value) => {
                countryInputRef.current!.value = value;

                if (addDetailsData?.organization[0]?.information) {
                  setAddDetailsData((prev) => {
                    const updatedAddDetails = deepClone(prev);
                    if (updatedAddDetails.organization[0].information.headquarter_location) {
                      updatedAddDetails.organization[0].information.headquarter_location.country = value;
                    }
                    updatedAddDetails.organization[0].verified = true;
                    return updatedAddDetails;
                  });
                }
              }}
            />
          </div>
        </div>
        <div className={Styles.formGroup}>
          <label>Team Size</label>
          <div className={Styles.container}>
            <img className={Styles.icon} src={GroupIcon} alt="group" />
            <input
              className={Styles.input}
              type="text"
              name="teamSize"
              value={addDetailsData?.organization[0]?.information?.number_of_employees || ""}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                if (addDetailsData?.organization[0]?.information) {
                  setAddDetailsData((prev) => {
                    const updatedAddDetails = deepClone(prev);
                    updatedAddDetails.organization[0].information.number_of_employees = parseInt(e.target.value);
                    updatedAddDetails.organization[0].verified = true;
                    return updatedAddDetails;
                  });
                }
              }}
            />
          </div>
        </div>
        <div className={Styles.formGroup}>
          <label>Funding</label>
          <div className={[Styles.container, Styles.fundingContainer].join(" ")} ref={fundingRef}>
            <img className={Styles.icon} src={FundingIcon} alt="funding" />

            <input
              className={Styles.input}
              type="text"
              name="funding"
              ref={fundingInputRef}
              defaultValue={
                addDetailsData?.organization[0]?.information?.funding?.funding_rounds?.[0]?.round_type || ""
              }
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                setFundingSearchTerm(e.target.value);
                setIsFundingSelected(false);
              }}
              onClick={() => {
                setIsFundingOpen(true);
              }}
            />

            <SearchDropdownMenu
              content={FundingStage.map((stage) => ({ name: stage }))}
              isSearchOpen={isFundingOpen}
              setIsSearchOpen={setIsFundingOpen}
              setIsSelected={setIsFundingSelected}
              searchTerm={fundingSearchTerm}
              setSearchTerm={(value) => {
                fundingInputRef.current!.value = value;

                if (addDetailsData?.organization[0]?.information?.funding) {
                  setAddDetailsData((prev) => {
                    const updatedAddDetails = deepClone(prev);
                    if (updatedAddDetails.organization[0].information.funding) {
                      updatedAddDetails.organization[0].information.funding = {
                        total_funding: null,
                        funding_rounds: [],
                      };
                    }
                    if (updatedAddDetails.organization[0].information.funding!.funding_rounds) {
                      updatedAddDetails.organization[0].information.funding!.funding_rounds = [
                        {
                          round_type: null,
                          amount: null,
                          year: null,
                        },
                      ];
                    }
                    //TODO: need to fix the index for the funding_rounds
                    updatedAddDetails.organization[0].information.funding!.funding_rounds![0].round_type = value;
                    updatedAddDetails.organization[0].verified = true;
                    return updatedAddDetails;
                  });
                }
              }}
            />
          </div>
        </div>
      </div>
      <div className={Styles.formGroup}>
        <label>About</label>

        <textarea
          name="about"
          placeholder="Describe your company here"
          value={addDetailsData?.organization[0]?.information?.description || ""}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
            if (addDetailsData?.organization[0]?.information) {
              setAddDetailsData((prev) => {
                const updatedAddDetails = deepClone(prev);
                updatedAddDetails.organization[0].information.description = e.target.value;
                updatedAddDetails.organization[0].verified = true;
                return updatedAddDetails;
              });
            }
          }}
          rows={3}
        />
      </div>
      {addDetailsData?.leadDetails?.enrichment_type === "infuse" && (
        <ReachMethod
          index={0}
          reachOutData={addDetailsData?.organization[0]?.information?.contact}
          setAddDetailsData={
            setAddDetailsData as (data: AddDetailsData | ((prev: AddDetailsData) => AddDetailsData)) => void
          }
          to="organization"
        />
      )}

      {addDetailsData?.persona && (
        <AddProfile profileData={addDetailsData?.persona} setAddDetailsData={setAddDetailsData} />
      )}
    </div>
  );
};

export default Adddetails;
