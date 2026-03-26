import React, { useState, useMemo } from "react";
import TimeFilter from "../TimeFilter";
import InfoIcon from "@components/InfoIcon";
import Tooltip from "@components/Tooltip";
import Avatar from "@app/components/Avatar";
import ContentShimmer from "@app/components/ContentShimmer";
import { useGetTeamPerformanceQuery } from "@services/api/backend/analytics";
import { useFetchUserQuery } from "@services/api/backend/auth";
import styles from "./index.module.scss";
import { useFetchTeamQuery } from "@services/api/backend/company";

interface PerformerData {
  id: number;
  name: string;
  email?: string; // Optional field since API might not provide it
  avatar: string;
  role: string;
  networkActive: boolean;
  networkSize?: number;
  logins: number;
  accountsAdded: number;
  accountsReached: number;
  accountsConcluded: number;
}

interface TeamBestPerformersProps {
  className?: string;
  activeCompany?: any;
}

const TeamBestPerformers: React.FC<TeamBestPerformersProps> = ({ className = "", activeCompany }) => {
  const [selectedTimeRange, setSelectedTimeRange] = useState<string>("weekly");

  // Get user and company information
  const { data: user } = useFetchUserQuery();
  const companyId = activeCompany?.id || user?.company?.id;

  // fetch members
  const { data: members } = useFetchTeamQuery(activeCompany, { skip: !companyId });

  const {
    data: teamData,
    isLoading,
    error,
  } = useGetTeamPerformanceQuery(
    {
      companyId: companyId!,
      duration: selectedTimeRange,
    },
    {
      skip: !companyId,
    }
  );

  const getRole = (name: string) => {
    switch (name) {
      case "super_admin":
        return "SUPER ADMIN";
      case "admin":
        return "ADMIN";
      default:
        return "TEAM MEMBER";
    }
  };

  // Transform API data to component format
  const performersData: PerformerData[] = useMemo(() => {
    if (!teamData) return [];

    return teamData.map((member, index) => ({
      id: index,
      name: member.name,
      email: undefined, // TeamMember API doesn't provide email, could be enhanced with team data
      avatar: member.photo_url || "",
      role: getRole(members?.find((m) => m.name === member.name)?.role || ""),
      networkActive: member.network_contribution > 0,
      networkSize: member.network_contribution,
      logins: member.login_counts,
      accountsAdded: member.leads_unlocked, // Using leads_unlocked as accounts added
      accountsReached: Math.floor(member.leads_unlocked * 0.7), // Estimated 70% reached
      accountsConcluded: Math.floor(member.leads_unlocked * 0.2), // Estimated 20% concluded
    }));
  }, [teamData]);

  // Handle loading state
  if (isLoading) {
    const rootClassName = [styles.container, className].filter(Boolean).join(" ");
    return (
      <div className={rootClassName}>
        <ContentShimmer variant="list" rows={4} ariaLabel="Loading team performance" />
      </div>
    );
  }

  // Handle error state
  if (error) {
    console.error("Error fetching team performance:", error);
    return (
      <div className={`${styles.container} ${className}`}>
        <div className={styles.errorState}>Error loading team performance</div>
      </div>
    );
  }

  // Calculate max logins for relative bar sizing
  const maxLogins = Math.max(...performersData.map((performer) => performer.logins));

  const handleTimeFilterChange = (range: string) => {
    setSelectedTimeRange(range);
  };

  // const formatNumber = (num: number): string => {
  //   if (num >= 1000) {
  //     return `${(num / 1000).toFixed(1)}k`;
  //   }
  //   return num.toString();
  // };

  return (
    <div className={`${styles.container} ${className}`}>
      {/* Analytics Header */}
      <div className={styles.analyticsHeader}>
        <div className={styles.headerLeft}>
          <h2 className={styles.sectionTitle}>Team Performance</h2>
          <InfoIcon
            header="Team Performance Analytics"
            description="Compare team member performance based on lead generation, outreach activities, and response rates. Identify top performers and areas for improvement to boost overall team productivity."
            image={{
              src: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=200&fit=crop",
              alt: "Team performance analytics",
            }}
            learnMore={{
              text: "Enhance Team Performance",
              external: true,
            }}
            placement="bottom-start"
          />
        </div>
        <div className={styles.headerRight}>
          <TimeFilter
            timeOptions={[
              { value: "weekly", label: "Weekly" },
              { value: "monthly", label: "Monthly" },
            ]}
            selectedPeriod={selectedTimeRange.charAt(0).toUpperCase() + selectedTimeRange.slice(1)}
            onChange={handleTimeFilterChange}
            className={styles.timeFilter}
          />
        </div>
      </div>

      <div className={styles.tableContainer}>
        <div className={styles.tableHeader}>
          <div className={styles.rankHeader}>#</div>
          <div className={styles.nameHeader}>Member</div>
          <div className={styles.roleHeader}>User Role</div>
          <div className={styles.progressHeader}>Logins</div>
        </div>

        <div className={styles.performersList}>
          {performersData.map((performer, index) => (
            <div key={performer.id} className={styles.performerRow}>
              <div className={styles.rankNumber}>{index + 1}</div>

              <div className={styles.performerInfo}>
                <Avatar src={performer.avatar || undefined} name={performer.name} size="sm" className={styles.avatar} />
                <div className={styles.nameSection}>
                  <h4 className={styles.name}>{performer.name}</h4>
                </div>
              </div>

              <div className={styles.roleColumn}>
                <span
                  className={`${styles.rolePill} ${
                    performer.role === "SUPER ADMIN" || performer.role === "ADMIN"
                      ? styles.roleAdmin
                      : styles.roleMember
                  }`}
                >
                  {performer.role}
                </span>
              </div>

              <div className={styles.progressSection}>
                <Tooltip
                  header="Login Activity"
                  description={`${performer.name} has logged in ${performer.logins} times. This indicates their engagement level with the platform.`}
                  placement="top"
                >
                  <div className={styles.progressContainer}>
                    <div className={styles.progressBar}>
                      <div
                        className={styles.progressFill}
                        style={{
                          width:
                            performer.logins === 0
                              ? "fit-content"
                              : maxLogins > 0
                                ? `${Math.max((performer.logins / maxLogins) * 100, 2)}%`
                                : performer.logins > 0
                                  ? "2%"
                                  : "fit-content",
                        }}
                      >
                        <span className={styles.progressLabel}>{performer.logins}</span>
                      </div>
                    </div>
                  </div>
                </Tooltip>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TeamBestPerformers;
