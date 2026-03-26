import React, { useState, useEffect } from "react";
import { Users, Shield, Network } from "lucide-react";
import Styles from "./index.module.scss";
import PlayBrewingGif from "@assets/animations/playbrewing.gif";
import MultiStepLoader, { Step } from "../MultiStepLoader";

interface LeadsPopulationPendingProps {
  variant?: "dashboard" | "minimal";
  title?: string;
  description?: string;
}

const LeadsPopulationPending: React.FC<LeadsPopulationPendingProps> = ({
  variant = "dashboard",
  title = "Setting Up Your Receptors & Plays",
  description = "Analyzing your business profile and searching for high-quality leads across multiple networks. Typically takes 25-60 minutes.",
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState(() => {
    const saved = localStorage.getItem("leadsPopulationProgress");
    return saved ? parseFloat(saved) : 0;
  });
  const [leadsCount, setLeadsCount] = useState(() => {
    const saved = localStorage.getItem("leadsPopulationCount");
    return saved ? parseInt(saved) : 0;
  });
  const [networksConnected] = useState(0);

  // MultiStepLoader steps configuration
  const loadingSteps: Step[] = React.useMemo(
    () => [
      {
        text: "Analyzing Your Business Profile",
        afterText: "Business Profile Analyzed",
        duration: 3000,
      },
      {
        text: "Activating Sources",
        afterText: "Sources Activated",
        duration: 4000,
      },
      {
        text: "Scanning Sources for Leads",
        afterText: "Lead Scanning Complete",
        duration: 500000,
      },
      {
        text: "Prioritizing Opportunities",
        afterText: "Opportunities Prioritized",
        duration: 3000,
      },
      {
        text: "Finalizing Lead Feed",
        afterText: "Lead Feed Ready",
        duration: 2000,
        action: () => {
          // Mark as complete and stop loading
          setTimeout(() => {
            setIsLoading(false);
          }, 2000);
        },
      },
    ],
    []
  );

  // Save state to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem("leadsPopulationProgress", progress.toString());
  }, [progress]);

  useEffect(() => {
    localStorage.setItem("leadsPopulationCount", leadsCount.toString());
  }, [leadsCount]);

  // Simulate progress that gets stuck between 50-75%
  useEffect(() => {
    // Initialize with some progress if component remounts
    if (progress === 0) {
      setProgress(45 + Math.random() * 10); // Start between 45-55%
      setLeadsCount(Math.floor(Math.random() * 50) + 20);
    }

    // Start from current progress and continue
    const initialProgress = setInterval(() => {
      setProgress((prev) => {
        if (prev < 50) {
          return prev + Math.random() * 3 + 1;
        }
        return prev;
      });
    }, 200);

    // Once at 50%, slow down and get stuck between 50-75%
    const stuckProgress = setTimeout(() => {
      const stuckInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 50 && prev < 75) {
            // Very slow progress, occasionally moving forward
            return prev + (Math.random() < 0.1 ? Math.random() * 0.5 : 0);
          }
          return prev;
        });
      }, 3000);

      return () => clearInterval(stuckInterval);
    }, 1000);

    const leadsInterval = setInterval(() => {
      setLeadsCount((prev) => prev + Math.floor(Math.random() * 8) + 2);
    }, 2500);

    return () => {
      clearInterval(initialProgress);
      clearTimeout(stuckProgress);
      clearInterval(leadsInterval);
    };
  }, []);

  // Handle MultiStepLoader events
  const handleStepStateChange = React.useCallback(() => {
    // Could be used for additional state management if needed
  }, []);

  const handleLoadingComplete = React.useCallback(() => {
    // Loading is complete, but keep the UI visible for a moment
    setTimeout(() => {
      setIsLoading(false);
    }, 1000);
  }, []);

  if (variant === "minimal") {
    return (
      <div className={Styles.leadsPopulationPendingMinimal}>
        <div className={Styles.leadsPopulationPendingMinimalIcon}>
          <img src={PlayBrewingGif} alt="Processing animation" />
        </div>
        <h3 className={Styles.leadsPopulationPendingMinimalTitle}>{title}</h3>
        <p className={Styles.leadsPopulationPendingMinimalDescription}>{description}</p>
        <div className={Styles.leadsPopulationPendingMinimalProgress}>
          <div className={Styles.leadsPopulationPendingMinimalProgressBar}>
            <div className={Styles.leadsPopulationPendingMinimalProgressFill} style={{ width: `${progress}%` }} />
          </div>
          <span className={Styles.leadsPopulationPendingMinimalProgressText}>{Math.round(progress)}% Complete</span>
        </div>
      </div>
    );
  }

  return (
    <div className={Styles.leadsPopulationPending}>
      {/* Notification */}
      <div className={Styles.leadsPopulationPendingNotification}>
        <div className={Styles.leadsPopulationPendingNotificationIcon}>
          <Shield size={16} />
        </div>
        <div className={Styles.leadsPopulationPendingNotificationContent}>
          <span className={Styles.leadsPopulationPendingNotificationText}>
            We'll notify you when ready • Email notification once your lead feed is populated
          </span>
        </div>
      </div>

      {/* Header with Progress */}
      <div className={Styles.leadsPopulationPendingHeader}>
        <div className={Styles.leadsPopulationPendingHeaderContent}>
          <div className={Styles.leadsPopulationPendingHeaderIcon}>
            <img src={PlayBrewingGif} alt="Processing animation" />
          </div>
          <div className={Styles.leadsPopulationPendingHeaderText}>
            <h1 className={Styles.leadsPopulationPendingHeaderTitle}>{title}</h1>
            <p className={Styles.leadsPopulationPendingHeaderDescription}>{description}</p>
          </div>
        </div>

        <div className={Styles.leadsPopulationPendingProgress}>
          <div className={Styles.leadsPopulationPendingProgressHeader}>
            <span className={Styles.leadsPopulationPendingProgressLabel}>Scanning Networks</span>
            <span className={Styles.leadsPopulationPendingProgressPercent}>{Math.round(progress)}%</span>
          </div>
          <div className={Styles.leadsPopulationPendingProgressBar}>
            <div className={Styles.leadsPopulationPendingProgressFill} style={{ width: `${progress}%` }} />
          </div>
          <div className={Styles.leadsPopulationPendingProgressStatus}>
            {progress < 50
              ? "Initializing connections..."
              : progress < 75
                ? "Scanning data sources..."
                : "Processing results..."}
          </div>
        </div>
      </div>

      {/* Process Steps */}
      <div className={Styles.leadsPopulationPendingSteps}>
        <h3 className={Styles.leadsPopulationPendingStepsTitle}>Setup Progress</h3>
        <MultiStepLoader
          steps={loadingSteps}
          loading={isLoading}
          onStateChange={handleStepStateChange}
          onComplete={handleLoadingComplete}
        />
      </div>

      {/* Live Lead Discovery */}
      <div className={Styles.leadsPopulationPendingLeads}>
        <div className={Styles.leadsPopulationPendingLeadsHeader}>
          <h3 className={Styles.leadsPopulationPendingLeadsTitle}>Live Lead Discovery</h3>
          <div className={Styles.leadsPopulationPendingLeadsTags}>
            <div className={Styles.leadsPopulationPendingLeadsTag}>
              <div
                className={[Styles.leadsPopulationPendingIconBox, Styles.leadsPopulationPendingIconBoxBlue].join(" ")}
              >
                <Users size={16} />
              </div>
              <span className={Styles.leadsPopulationPendingLeadsTagNumber}>{leadsCount.toLocaleString()}</span>
              <span className={Styles.leadsPopulationPendingLeadsTagLabel}>Leads Found</span>
            </div>
            <div className={Styles.leadsPopulationPendingLeadsTag}>
              <Network size={16} />
              <span className={Styles.leadsPopulationPendingLeadsTagNumber}>{networksConnected}</span>
              <span className={Styles.leadsPopulationPendingLeadsTagLabel}>Sources Activated</span>
            </div>
          </div>
        </div>
        <div className={Styles.leadsPopulationPendingLeadsScroll}>
          <div className={Styles.leadsPopulationPendingLeadsTrack}>
            {Array.from({ length: 20 }, (_, i) => {
              const companyNames = [
                "TechCorp Solutions",
                "DataFlow Inc",
                "CloudBase Systems",
                "AI Innovations",
                "NextGen Technologies",
                "SmartData Labs",
                "FutureTech Corp",
                "InnovateHub",
                "Digital Dynamics",
                "Quantum Systems",
                "CyberTech Solutions",
                "DataVault Inc",
                "TechFlow Systems",
                "CloudTech Innovations",
                "SmartBase Corp",
                "NextWave Tech",
                "DataStream Solutions",
                "TechVision Inc",
                "CloudCore Systems",
                "InnovateTech",
              ];
              const industries = [
                "Technology",
                "Software",
                "AI/ML",
                "Cloud",
                "Data Analytics",
                "SaaS",
                "Fintech",
                "HealthTech",
              ];
              const isVisible = leadsCount > i * 8;
              const isBlurred = leadsCount > i * 8 && leadsCount < (i + 3) * 8;

              return (
                <div
                  key={i}
                  className={`${Styles.leadsPopulationPendingLeadCard} ${
                    isVisible ? Styles.leadsPopulationPendingLeadCardVisible : ""
                  }`}
                  style={{ animationDelay: `${i * 0.2}s` }}
                >
                  <div className={Styles.leadsPopulationPendingLeadCardHeader}>
                    <div
                      className={`${Styles.leadsPopulationPendingLeadCardAvatar} ${isBlurred ? Styles.leadsPopulationPendingLeadCardAvatarBlurred : ""}`}
                    >
                      <div className={Styles.leadsPopulationPendingLeadCardAvatarPlaceholder}>
                        <span className={Styles.leadsPopulationPendingLeadCardAvatarInitials}>
                          {companyNames[i].charAt(0)}
                        </span>
                      </div>
                      <img
                        src={`https://randomuser.me/api/portraits/men/${i % 50}.jpg`}
                        alt={`Avatar for ${companyNames[i]}`}
                        className={Styles.leadsPopulationPendingLeadCardAvatarImage}
                        onLoad={(e) => {
                          const target = e.target as HTMLImageElement;
                          const placeholder = target.previousElementSibling as HTMLElement;
                          if (placeholder) {
                            placeholder.style.display = "none";
                          }
                        }}
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          const placeholder = target.previousElementSibling as HTMLElement;
                          if (placeholder) {
                            placeholder.style.display = "flex";
                          }
                          // Try women portraits as fallback
                          target.src = `https://randomuser.me/api/portraits/women/${i % 50}.jpg`;
                          target.onerror = () => {
                            // Final fallback to UI Avatars
                            target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(companyNames[i])}&size=32&background=3b82f6&color=ffffff`;
                          };
                        }}
                      />
                    </div>
                    <div className={Styles.leadsPopulationPendingLeadCardInfo}>
                      <div className={Styles.leadsPopulationPendingLeadCardCompany}>
                        <span className={Styles.leadsPopulationPendingLeadCardCompanyFirst}>
                          {companyNames[i].charAt(0)}
                        </span>
                        <span className={Styles.leadsPopulationPendingLeadCardCompanyBlurred}>
                          {companyNames[i].slice(1)}
                        </span>
                      </div>
                      <div className={Styles.leadsPopulationPendingLeadCardIndustry}>
                        {industries[i % industries.length]}
                      </div>
                    </div>
                  </div>
                  <div className={Styles.leadsPopulationPendingLeadCardMatch}>
                    <span className={Styles.leadsPopulationPendingLeadCardMatchLabel}>Match Score</span>
                    <span className={Styles.leadsPopulationPendingLeadCardMatchValue}>
                      {Math.floor(Math.random() * 20) + 80}%
                    </span>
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

export default LeadsPopulationPending;
