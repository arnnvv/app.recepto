import { useState } from "react";
import Styles from "./index.module.scss";
import addIcon from "@assets/icons/new/add-blue.svg";
import PersonIcon from "@assets/icons/new/person-gray.svg";
import WorkIcon from "@assets/icons/new/work-case.svg";
import ThreeDotsIcon from "@assets/icons/new/three-dots.svg";
import CheckIcon from "@assets/icons/new/check.svg";
import ReachMethod from "../ReachMethod";
import DeleteIcon from "@assets/icons/new/delete.svg";
import { AddDetailsData, ManualEnrichedPersona } from "@app/types/model";
import { deepClone } from "@utils/data-utils/copy";
import { EmptyPersonDetails } from "@utils/constants/data";
import { generateRandomAlphanumeric } from "@utils/data-utils/random";
import { extractNames } from "@utils/data-utils/leads";

type AddProfileProps = {
  profileData: ManualEnrichedPersona[];
  setAddDetailsData: (data: AddDetailsData | ((prev: AddDetailsData) => AddDetailsData)) => void;
};

const AddProfile = ({ profileData, setAddDetailsData }: AddProfileProps) => {
  const [activeTab, setActiveTab] = useState(0);
  const [onDeleteClick, setOnDeleteClick] = useState(false);

  return (
    <div className={Styles.profileContainer}>
      <div className={Styles.profileContainerHorizontalTabs}>
        <div className={Styles.profileContainerTabsHeader}>
          <div className={Styles.profileContainerTabsHeaderContent}>
            {profileData.slice(0, 3).map((profile, index) => {
              if (profile.deleted) {
                return null;
              }
              return (
                <div
                  key={`${index}-${activeTab}`}
                  className={[Styles.profileContainerTabButton, activeTab === index ? Styles.active : ""].join(" ")}
                  onClick={() => setActiveTab(index)}
                >
                  <span className="name">{profile?.information?.first_name || "Unknown Person"}</span>
                  {profile?.information?.current_employment?.designation && (
                    <span className="role">{` | ${profile?.information?.current_employment?.designation || ""}`}</span>
                  )}
                </div>
              );
            })}
          </div>
          {profileData.filter((profile) => !profile.deleted).length < 3 && (
            <div
              key={`${profileData.length}-${activeTab}`}
              className={Styles.profileContainerTabsHeaderAddButton}
              onClick={() => {
                setAddDetailsData((prev: AddDetailsData) => {
                  const updatedAddDetails = deepClone(prev);
                  updatedAddDetails.persona.push({
                    information: {
                      ...EmptyPersonDetails,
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
                    verified: false,
                  });
                  //TODO: need to remove this from the setState
                  setActiveTab(updatedAddDetails.persona.length - 1);
                  return updatedAddDetails;
                });
              }}
            >
              <img className={Styles.profileContainerTabsHeaderAddButtonIcon} src={addIcon} alt="add" />
              <span className={Styles.profileContainerTabsHeaderAddButtonText}>Add Profile</span>
            </div>
          )}
        </div>

        <div className={Styles.profileContainerTabsContentWrapper}>
          <div
            className={Styles.profileContainerTabsContentSlider}
            style={{
              transform: `translateX(-${activeTab * 100}%)`,
            }}
          >
            {profileData.map((profile, index) => {
              // if (profile.deleted) {
              //   return null;
              // }
              return (
                <div className={Styles.profileContainerTabCard} key={`${index}-${activeTab}`}>
                  <div className={Styles.profileContainerTabCardContent}>
                    <div className={Styles.profileContainerTabCardContentForm}>
                      <div className={Styles.formGroup}>
                        <label>Name</label>
                        <div className={Styles.container}>
                          <img className={Styles.icon} src={PersonIcon} alt="person" />
                          <input
                            className={Styles.input}
                            type="text"
                            name="name"
                            defaultValue={
                              (profile?.information?.first_name ?? "") +
                              " " +
                              (profile?.information?.middle_name ?? "") +
                              " " +
                              (profile?.information?.last_name ?? "")
                            }
                            onChange={(e) => {
                              setAddDetailsData((prev: AddDetailsData) => {
                                const updatedAddDetails = deepClone(prev);
                                const { firstName, middleName, lastName } = extractNames(e.target.value);
                                updatedAddDetails.persona[index].information.first_name = firstName;
                                updatedAddDetails.persona[index].information.middle_name = middleName;
                                updatedAddDetails.persona[index].information.last_name = lastName;
                                updatedAddDetails.persona[index].verified = true;
                                return updatedAddDetails;
                              });
                            }}
                          />
                        </div>
                      </div>

                      <div className={Styles.formGroup}>
                        <label>Job Title</label>
                        <div className={Styles.container}>
                          <img className={Styles.icon} src={WorkIcon} alt="work" />
                          <input
                            className={Styles.input}
                            type="text"
                            name="teamSize"
                            value={profile?.information?.current_employment?.designation ?? ""}
                            onChange={(e) => {
                              setAddDetailsData((prev: AddDetailsData) => {
                                const updatedAddDetails = deepClone(prev);
                                if (updatedAddDetails.persona[index].information.current_employment) {
                                  updatedAddDetails.persona[index].information.current_employment.designation =
                                    e.target.value;
                                } else {
                                  updatedAddDetails.persona[index].information.current_employment = {
                                    designation: e.target.value,
                                    organization: null,
                                    department: null,
                                    level: null,
                                    location: null,
                                    start_date: null,
                                    end_date: null,
                                  };
                                }
                                updatedAddDetails.persona[index].verified = true;
                                return updatedAddDetails;
                              });
                            }}
                          />
                        </div>
                      </div>

                      <div
                        className={Styles.profileContainerTabCardContentFormThreeDotsButton}
                        onClick={() => setOnDeleteClick(!onDeleteClick)}
                      >
                        <div className={Styles.profileContainerTabCardContentFormEmptyDiv}></div>
                        <div className={Styles.profileContainerTabCardContentFormThreeDotsButtonIcon}>
                          <img
                            className={Styles.profileContainerTabCardContentFormThreeDotsButtonIconImage}
                            src={ThreeDotsIcon}
                            alt="three-dots"
                          />
                        </div>
                      </div>
                    </div>

                    <div className={Styles.profileContainerTabCardContentCheckboxRow}>
                      <div className={Styles.profileContainerTabCardContentCheckboxRowContainer}>
                        <div
                          className={Styles.profileContainerTabCardContentCheckboxRowCheckboxContainer}
                          onClick={() => {
                            setAddDetailsData((prev: AddDetailsData) => ({
                              ...prev,
                              persona: prev.persona.map((persona, i) =>
                                i === index
                                  ? {
                                      ...persona,
                                      recommended: !persona.recommended,
                                      verified: true,
                                    }
                                  : persona
                              ),
                            }));
                          }}
                        >
                          {profile?.recommended && (
                            <img
                              className={Styles.profileContainerTabCardContentCheckboxRowCheckboxContainerIcon}
                              src={CheckIcon}
                              alt="check"
                            />
                          )}
                        </div>
                        <span className={Styles.profileContainerTabCardContentCheckboxRowText}>
                          Make it the recommended profile
                        </span>
                      </div>

                      {onDeleteClick && (
                        <div
                          className={Styles.profileContainerTabCardContentFormThreeDotsButtonIconDelete}
                          onClick={() => {
                            setAddDetailsData((prev: AddDetailsData) => {
                              const updatedAddDetails = deepClone(prev);
                              updatedAddDetails.persona[index].deleted = true;
                              updatedAddDetails.persona[index].verified = true;
                              if (!updatedAddDetails.persona[index].id) {
                                updatedAddDetails.persona.splice(index, 1);
                              }
                              const nonDeletedIndices = updatedAddDetails.persona
                                .map((profile, i) => ({
                                  index: i,
                                  deleted: profile.deleted,
                                }))
                                .filter((item) => !item.deleted)
                                .map((item) => item.index);

                              // Find the first index less than current index, or if none exists, the first index
                              const newActiveTab =
                                nonDeletedIndices.reverse().find((i) => i < index) ?? nonDeletedIndices[0];

                              //TODO: need to remove this from the setState
                              setActiveTab(newActiveTab);
                              return updatedAddDetails;
                            });
                            setOnDeleteClick(false);
                          }}
                        >
                          <img
                            className={Styles.profileContainerTabCardContentFormThreeDotsButtonIconImage}
                            src={DeleteIcon}
                            alt="delete"
                          />
                          <span className={Styles.profileContainerTabCardContentFormThreeDotsButtonIconText}>
                            Delete Profile
                          </span>
                        </div>
                      )}
                    </div>

                    <ReachMethod
                      index={index}
                      reachOutData={profile?.information?.contact}
                      setAddDetailsData={setAddDetailsData}
                      to="persona"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddProfile;
