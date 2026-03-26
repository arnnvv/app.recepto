import PhoneIcon from "@assets/icons/new/phone-blue.svg";
import EmailIcon from "@assets/icons/new/mail-blue.svg";
import LinkedInIcon from "@assets/icons/new/linkedin-blue.svg";
import XIcon from "@assets/icons/new/x.svg";
import Styles from "./index.module.scss";
import Contact from "./Contact";
import { AddDetailsData, EnrichedCompanyProfile, EnrichedContact } from "@app/types/model";
import { deepClone } from "@utils/data-utils/copy";
import { extractLinkedInUsername, extractXUsername } from "@utils/data-utils/leads";

type ReachMethodProps = {
  index: number;
  reachOutData: EnrichedContact | null;
  setAddDetailsData: (data: AddDetailsData | ((prev: AddDetailsData) => AddDetailsData)) => void;
  to: "organization" | "persona";
};

const ReachMethod = ({ index, reachOutData, setAddDetailsData, to }: ReachMethodProps) => {
  const ctaBtn = [
    {
      type: "phone",
      icon: PhoneIcon,
      data: reachOutData?.verified_phone_numbers,
      onClick: () => {
        setAddDetailsData((prev: AddDetailsData) => {
          const updatedAddDetails = deepClone(prev);
          let persona = undefined;
          if (to === "organization") {
            persona = updatedAddDetails.organization[0];
          } else {
            persona = updatedAddDetails.persona[index];
          }
          if (persona.information?.contact?.verified_phone_numbers) {
            persona.information.contact.verified_phone_numbers.push("");
          } else {
            persona.information.contact = {
              ...persona.information.contact,
              verified_phone_numbers: [""],
            };
          }
          return updatedAddDetails;
        });
      },
      onChange: (value: string, ctaIndex: number) => {
        setAddDetailsData((prev: AddDetailsData) => {
          const updatedAddDetails = deepClone(prev);
          let persona = undefined;
          if (to === "organization") {
            persona = updatedAddDetails.organization[0];
          } else {
            persona = updatedAddDetails.persona[index];
          }
          if (persona.information.contact?.verified_phone_numbers) {
            persona.information.contact.verified_phone_numbers[ctaIndex] = value;
          } else {
            persona.information.contact = {
              ...persona.information.contact,
              verified_phone_numbers: [value],
            };
          }
          persona.verified = true;
          return updatedAddDetails;
        });
      },

      onDelete: (ctaIndex: number) => {
        setAddDetailsData((prev: AddDetailsData) => {
          const updatedAddDetails = deepClone(prev);
          let persona = undefined;
          if (to === "organization") {
            persona = updatedAddDetails.organization[0];
          } else {
            persona = updatedAddDetails.persona[index];
          }
          if (persona.information.contact?.verified_phone_numbers) {
            if (!updatedAddDetails.persona[index].information.contact?.unverified_phone_numbers) {
              updatedAddDetails.persona[index].information.contact = {
                ...updatedAddDetails.persona[index].information.contact,
                unverified_phone_numbers: [],
              };
            }
            persona.information.contact?.unverified_phone_numbers?.push(
              persona.information.contact.verified_phone_numbers![ctaIndex]
            );
            persona.information.contact.verified_phone_numbers.splice(ctaIndex, 1);
          }
          persona.verified = true;
          return updatedAddDetails;
        });
      },
    },
    {
      type: "email",
      icon: EmailIcon,
      data: reachOutData?.verified_emails,
      onClick: () => {
        setAddDetailsData((prev: AddDetailsData) => {
          const updatedAddDetails = deepClone(prev);
          let persona = undefined;
          if (to === "organization") {
            persona = updatedAddDetails.organization[0];
          } else {
            persona = updatedAddDetails.persona[index];
          }
          if (persona.information?.contact?.verified_emails) {
            persona.information.contact.verified_emails.push("");
          } else {
            persona.information.contact = {
              ...persona.information.contact,
              verified_emails: [""],
            };
          }

          return updatedAddDetails;
        });
      },

      onChange: (value: string, ctaIndex: number) => {
        setAddDetailsData((prev: AddDetailsData) => {
          const updatedAddDetails = deepClone(prev);
          let persona = undefined;
          if (to === "organization") {
            persona = updatedAddDetails.organization[0];
          } else {
            persona = updatedAddDetails.persona[index];
          }
          if (persona.information.contact?.verified_emails) {
            persona.information.contact.verified_emails[ctaIndex] = value;
          } else {
            persona.information.contact = {
              ...persona.information.contact,
              verified_emails: [value],
            };
          }
          persona.verified = true;
          return updatedAddDetails;
        });
      },

      onDelete: (ctaIndex: number) => {
        setAddDetailsData((prev: AddDetailsData) => {
          const updatedAddDetails = deepClone(prev);
          let persona = undefined;
          if (to === "organization") {
            persona = updatedAddDetails.organization[0];
          } else {
            persona = updatedAddDetails.persona[index];
          }
          if (persona.information.contact?.verified_emails) {
            if (!persona.information.contact?.unverified_emails) {
              persona.information.contact = {
                ...persona.information.contact,
                unverified_emails: [],
              };
            }
            persona.information.contact?.unverified_emails?.push(
              persona.information.contact.verified_emails![ctaIndex]
            );
            persona.information.contact.verified_emails!.splice(ctaIndex, 1);
          }
          persona.verified = true;
          return updatedAddDetails;
        });
      },
    },
    {
      type: "linkedin",
      icon: LinkedInIcon,
      data:
        to === "organization"
          ? reachOutData?.verified_company_profiles?.filter((profile) => profile.platform === "linkedin")
          : reachOutData?.verified_social_profiles?.filter((profile) => profile.platform === "linkedin"),
      onClick: () => {
        setAddDetailsData((prev: AddDetailsData) => {
          const updatedAddDetails = deepClone(prev);
          let persona = undefined;
          if (to === "organization") {
            persona = updatedAddDetails.organization[0];
          } else {
            persona = updatedAddDetails.persona[index];
          }
          if (to === "organization") {
            if (persona.information?.contact?.verified_company_profiles) {
              persona.information.contact.verified_company_profiles?.push({
                platform: "linkedin",
                username: "",
                url: "",
              });
            } else {
              persona.information.contact = {
                ...persona.information.contact,
                verified_company_profiles: [
                  {
                    platform: "linkedin",
                    username: "",
                    url: "",
                  },
                ],
              };
            }
          } else {
            if (persona.information?.contact?.verified_social_profiles) {
              persona.information.contact.verified_social_profiles?.push({
                platform: "linkedin",
                username: "",
                url: "",
              });
            } else {
              persona.information.contact = {
                ...persona.information.contact,
                verified_social_profiles: [
                  {
                    platform: "linkedin",
                    username: "",
                    url: "",
                  },
                ],
              };
            }
          }
          return updatedAddDetails;
        });
      },

      onChange: (value: string, ctaIndex: number) => {
        setAddDetailsData((prev: AddDetailsData) => {
          const updatedAddDetails = deepClone(prev);
          let personaProfile = undefined;
          if (to === "organization") {
            if (!updatedAddDetails.organization[0].information.contact?.verified_company_profiles) {
              updatedAddDetails.organization[0].information.contact = {
                ...updatedAddDetails.organization[0].information.contact,
                verified_company_profiles: [],
              };
            }
            personaProfile = updatedAddDetails.organization[0].information.contact?.verified_company_profiles;
          } else {
            if (!updatedAddDetails.persona[index].information.contact?.verified_social_profiles) {
              updatedAddDetails.persona[index].information.contact = {
                ...updatedAddDetails.persona[index].information.contact,
                verified_social_profiles: [],
              };
            }
            personaProfile = updatedAddDetails.persona[index].information.contact?.verified_social_profiles;
          }
          if (personaProfile) {
            let count = 0;
            const actualIndex = personaProfile.findIndex(
              (profile) => profile.platform === "linkedin" && ++count === ctaIndex + 1
            );
            if (actualIndex !== -1) {
              personaProfile[actualIndex].url = value;
              const linkedinUsername = extractLinkedInUsername(value);
              if (linkedinUsername) {
                personaProfile[actualIndex].username = linkedinUsername;
              }
              if (to === "organization") {
                updatedAddDetails.organization[index].verified = true;
              } else {
                updatedAddDetails.persona[index].verified = true;
              }
            }
          }
          return updatedAddDetails;
        });
      },

      onDelete: (ctaIndex: number) => {
        setAddDetailsData((prev: AddDetailsData) => {
          const updatedAddDetails = deepClone(prev);
          let personaProfile = undefined;
          let personaUnverifiedProfile = undefined;
          if (to === "organization") {
            if (!updatedAddDetails.organization[0].information.contact?.unverified_company_profiles) {
              updatedAddDetails.organization[0].information.contact = {
                ...updatedAddDetails.organization[0].information.contact,
                unverified_company_profiles: [],
              };
            }
            personaProfile = updatedAddDetails.organization[0].information.contact?.verified_company_profiles;
            personaUnverifiedProfile =
              updatedAddDetails.organization[0].information.contact?.unverified_company_profiles;
          } else {
            if (!updatedAddDetails.persona[index].information.contact?.unverified_social_profiles) {
              updatedAddDetails.persona[index].information.contact = {
                ...updatedAddDetails.persona[index].information.contact,
                unverified_social_profiles: [],
              };
            }
            personaProfile = updatedAddDetails.persona[index].information.contact?.verified_social_profiles;
            personaUnverifiedProfile = updatedAddDetails.persona[index].information.contact?.unverified_social_profiles;
          }
          if (personaProfile) {
            let count = 0;
            const actualIndex = personaProfile.findIndex(
              (profile) => profile.platform === "linkedin" && ++count === ctaIndex + 1
            );
            if (actualIndex !== -1) {
              if (personaUnverifiedProfile) {
                personaUnverifiedProfile.push(personaProfile[actualIndex]);
              }
              personaProfile.splice(actualIndex, 1);
              if (to === "organization") {
                updatedAddDetails.organization[index].verified = true;
              } else {
                updatedAddDetails.persona[index].verified = true;
              }
            }
          }
          return updatedAddDetails;
        });
      },
    },
    {
      type: "X",
      icon: XIcon,
      data:
        to === "organization"
          ? reachOutData?.verified_company_profiles?.filter((profile) => profile.platform === "X")
          : reachOutData?.verified_social_profiles?.filter((profile) => profile.platform === "X"),
      onClick: () => {
        setAddDetailsData((prev: AddDetailsData) => {
          const updatedAddDetails = deepClone(prev);
          let persona = undefined;

          if (to === "organization") {
            persona = updatedAddDetails.organization[0];
          } else {
            persona = updatedAddDetails.persona[index];
          }

          if (to === "organization") {
            if (persona.information?.contact?.verified_company_profiles) {
              persona.information.contact.verified_company_profiles?.push({
                platform: "X",
                username: "",
                url: "",
              });
            } else {
              persona.information.contact = {
                ...persona.information.contact,
                verified_company_profiles: [
                  {
                    platform: "X",
                    username: "",
                    url: "",
                  },
                ],
              };
            }
          } else {
            if (persona.information?.contact?.verified_social_profiles) {
              persona.information.contact.verified_social_profiles?.push({
                platform: "X",
                username: "",
                url: "",
              });
            } else {
              persona.information.contact = {
                ...persona.information.contact,
                verified_social_profiles: [
                  {
                    platform: "X",
                    username: "",
                    url: "",
                  },
                ],
              };
            }
          }
          return updatedAddDetails;
        });
      },

      onChange: (value: string, ctaIndex: number) => {
        setAddDetailsData((prev: AddDetailsData) => {
          const updatedAddDetails = deepClone(prev);
          let personaProfile = undefined;
          if (to === "organization") {
            if (!updatedAddDetails.organization[0].information.contact?.verified_company_profiles) {
              updatedAddDetails.organization[0].information.contact = {
                ...updatedAddDetails.organization[0].information.contact,
                verified_company_profiles: [],
              };
            }
            personaProfile = updatedAddDetails.organization[0].information.contact?.verified_company_profiles;
          } else {
            if (!updatedAddDetails.persona[index].information.contact?.verified_social_profiles) {
              updatedAddDetails.persona[index].information.contact = {
                ...updatedAddDetails.persona[index].information.contact,
                verified_social_profiles: [],
              };
            }
            personaProfile = updatedAddDetails.persona[index].information.contact?.verified_social_profiles;
          }
          if (personaProfile) {
            let count = 0;
            const actualIndex = personaProfile.findIndex(
              (profile) => profile.platform === "X" && ++count === ctaIndex + 1
            );
            if (actualIndex !== -1) {
              personaProfile[actualIndex].url = value;
              const XUsername = extractXUsername(value);
              if (XUsername) {
                personaProfile[actualIndex].username = XUsername;
              }
              if (to === "organization") {
                updatedAddDetails.organization[index].verified = true;
              } else {
                updatedAddDetails.persona[index].verified = true;
              }
            }
          }
          return updatedAddDetails;
        });
      },

      onDelete: (ctaIndex: number) => {
        setAddDetailsData((prev: AddDetailsData) => {
          const updatedAddDetails = deepClone(prev);
          let personaProfile = undefined;
          let personaUnverifiedProfile = undefined;
          if (to === "organization") {
            if (!updatedAddDetails.organization[0].information.contact?.unverified_company_profiles) {
              updatedAddDetails.organization[0].information.contact = {
                ...updatedAddDetails.organization[0].information.contact,
                unverified_company_profiles: [],
              };
            }
            personaProfile = updatedAddDetails.organization[0].information.contact?.verified_company_profiles;
            personaUnverifiedProfile =
              updatedAddDetails.organization[0].information.contact?.unverified_company_profiles;
          } else {
            if (!updatedAddDetails.persona[index].information.contact?.unverified_social_profiles) {
              updatedAddDetails.persona[index].information.contact = {
                ...updatedAddDetails.persona[index].information.contact,
                unverified_social_profiles: [],
              };
            }
            personaProfile = updatedAddDetails.persona[index].information.contact?.verified_social_profiles;
            personaUnverifiedProfile = updatedAddDetails.persona[index].information.contact?.unverified_social_profiles;
          }
          if (personaProfile) {
            let count = 0;
            const actualIndex = personaProfile.findIndex(
              (profile) => profile.platform === "X" && ++count === ctaIndex + 1
            );
            if (actualIndex !== -1) {
              if (personaUnverifiedProfile) {
                personaUnverifiedProfile.push(personaProfile[actualIndex]);
              }
              personaProfile.splice(actualIndex, 1);
              if (to === "organization") {
                updatedAddDetails.organization[index].verified = true;
              } else {
                updatedAddDetails.persona[index].verified = true;
              }
            }
          }
          return updatedAddDetails;
        });
      },
    },
  ];

  return (
    <div className={Styles.reachoutFooterContainer}>
      <div className={Styles.reachoutFooter}>
        <div className={Styles.reachoutTitle}>Reach Out</div>
        <div className={Styles.ctaContainer}>
          <div className={Styles.ctaContainerTitle}>Add a new CTA</div>
          <div className={Styles.ctaContainerIcons}>
            {ctaBtn.map((cta, index) => (
              <div className={Styles.ctaContainerBtn} key={index} onClick={cta.onClick}>
                <img className={Styles.ctaContainerIcon} src={cta.icon} alt={cta.type} />
              </div>
            ))}
          </div>
        </div>
      </div>
      {ctaBtn.map((cta, index) =>
        cta.data?.map((data, ctaIndex) => (
          <Contact
            key={`${index}-${ctaIndex}`}
            content={
              cta.type !== "linkedin" && cta.type !== "X" ? (data as string) : (data as EnrichedCompanyProfile).url
            }
            type={cta.type}
            onChange={(value) => cta.onChange(value, ctaIndex)}
            onDelete={() => cta.onDelete(ctaIndex)}
          />
        ))
      )}
    </div>
  );
};

export default ReachMethod;
