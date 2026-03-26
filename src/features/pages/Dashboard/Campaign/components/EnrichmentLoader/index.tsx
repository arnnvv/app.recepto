import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import Styles from "./index.module.scss";

type ContactEnrichmentLoaderAnimation = "fade-out" | "typewriter";

const ContactEnrichmentLoader = ({ isLong }: { isLong?: boolean }) => {
  const processTextList = isLong
    ? ["Awakening New Receptors...", "Generating links..."]
    : [
        "Waking the receptors",
        "Diving into data",
        "Extracting decision matrices",
        "Decrypting account signals",
        "Compiling identity graphs",
        "Unmasking decision makers",
        "Fetching contact intel",
        "Rewinding buyer history",
        "Syncing enrichment pipelines",
        "Almost there… stay sharp",
      ];

  const [processtextIndex, setProcessTextIndex] = useState(0);
  const [animationClass, setAnimationClass] = useState<ContactEnrichmentLoaderAnimation>("typewriter");

  useEffect(() => {
    const updateTextAnimation = () => {
      setTimeout(() => {
        setAnimationClass("fade-out");
        setTimeout(() => {
          setAnimationClass("typewriter");
          setProcessTextIndex((prevIndex) => {
            if (prevIndex < processTextList.length - 1) {
              updateTextAnimation();
              return prevIndex + 1;
            }
            return prevIndex;
          });
        }, 2000);
      }, 4000);
    };

    updateTextAnimation();
  }, []);

  return (
    <div className={[Styles.contactEnrichmentLoader, isLong ? Styles.contactEnrichmentLoaderLong : ""].join(" ")}>
      <div className={Styles.contactEnrichmentLoaderContent}>
        <div className={Styles.loaderAnimation}>
          <Sparkles
            fill={isLong ? "#2859DF" : "#03b8b8"}
            color={isLong ? "#2859DF" : "#03b8b8"}
            size={16}
            className={Styles.sparkleIcon}
          />
          <div className={Styles.progressBar}>
            <div className={Styles.progressIndicator}></div>
          </div>
        </div>
        <div className={Styles.loaderText}>
          <p
            className={[
              Styles.loaderTextContent,
              Styles[
                "loaderTextAnimation" +
                  animationClass.charAt(0).toUpperCase() +
                  animationClass.slice(1).replace("-", "")
              ],
            ].join(" ")}
          >
            {processTextList[processtextIndex]}
          </p>
          <p className={Styles.loaderSubtext}>
            {isLong
              ? "It's taking longer than usual. Check back after sometime."
              : "It usually takes upto 5-7 mins, we'll notify you when it's done."}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ContactEnrichmentLoader;
