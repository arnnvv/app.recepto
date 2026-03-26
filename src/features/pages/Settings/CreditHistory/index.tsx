import React, { useState, useMemo } from "react";
import {
  Users,
  Mail,
  Linkedin,
  Search,
  CreditCard,
  Gift,
  Clock,
  X,
  Calendar,
  TrendingUp,
  TrendingDown,
  Minus,
  Activity as ActivityIcon,
  Filter,
} from "lucide-react";
import { ActivityLogCard } from "@components/ActivityLogCard";
import { SETTINGS_ROUTES } from "@utils/constants/settings-routes";
import {
  Activity,
  ActivityType,
  ActivityCategory,
  ContactEnrichmentDetails,
  LeadGenerationDetails,
  BulkOperationsDetails,
  EmailCampaignsDetails,
  PromotionalCreditsDetails,
  PlanManagementDetails,
  CreditExpirationDetails,
} from "@app/types/model/base";
import usePaginatedActivities from "@app/hooks/use-paginated-activities";
import CreditsInfo from "@app/components/CreditsInfo";
import styles from "./index.module.scss";

// --- Types --- //
type CreditChangeType = "bonus" | "spent" | "free";

interface FilterState {
  categories: string[];
  creditTypes: CreditChangeType[];
}

type ActivityWithUI = Activity & {
  id: string;
  categoryLabel: string;
  credits: number;
  description: string;
  cta_action?: string;
  cta_url?: string;
};

// Helper functions to transform API data to UI format
const getCategoryLabel = (category: ActivityCategory): string => {
  switch (category) {
    case ActivityCategory.CONTACT_ENRICHMENT:
      return "Contact Enrichment";
    case ActivityCategory.LEAD_GENERATION:
      return "Lead Generation";
    case ActivityCategory.BULK_OPERATIONS:
      return "Bulk Operations";
    case ActivityCategory.EMAIL_CAMPAIGNS:
      return "Email Campaigns";
    case ActivityCategory.PROMOTIONAL_CREDITS:
      return "Promotional Credits";
    case ActivityCategory.PLAN_MANAGEMENT:
      return "Plan Management";
    case ActivityCategory.CREDIT_EXPIRATION:
      return "Credit Expiration";
    default:
      return "Activity";
  }
};

const calculateCredits = (activity: Activity): number => {
  switch (activity.category) {
    case ActivityCategory.CONTACT_ENRICHMENT:
      return -1; // Usually costs 1 credit
    case ActivityCategory.BULK_OPERATIONS: {
      const bulkDetails = activity.details as BulkOperationsDetails;
      return -(bulkDetails.credits_overview?.used || 0);
    }
    case ActivityCategory.PROMOTIONAL_CREDITS: {
      const promoDetails = activity.details as PromotionalCreditsDetails;
      return promoDetails.credits_added || 0;
    }
    case ActivityCategory.PLAN_MANAGEMENT: {
      const planDetails = activity.details as PlanManagementDetails;
      return planDetails.features?.credits || 0;
    }
    case ActivityCategory.CREDIT_EXPIRATION: {
      const expiredDetails = activity.details as CreditExpirationDetails;
      return -(expiredDetails.credits_expired || 0);
    }
    case ActivityCategory.LEAD_GENERATION:
    case ActivityCategory.EMAIL_CAMPAIGNS:
    default:
      return 0; // Free activities
  }
};

const generateDescription = (activity: Activity): string => {
  switch (activity.category) {
    case ActivityCategory.CONTACT_ENRICHMENT: {
      const enrichmentDetails = activity.details as ContactEnrichmentDetails;
      return `Found enrichment data for ${enrichmentDetails.prospect_name} at ${enrichmentDetails.company_name}`;
    }
    case ActivityCategory.LEAD_GENERATION: {
      const leadDetails = activity.details as LeadGenerationDetails;
      return `Generated ${leadDetails.leads_added} leads from "${leadDetails.play_name}"`;
    }
    case ActivityCategory.BULK_OPERATIONS: {
      const bulkDetails = activity.details as BulkOperationsDetails;
      return `Bulk enrichment for ${bulkDetails.total_leads} leads in "${bulkDetails.campaign_name}"`;
    }
    case ActivityCategory.EMAIL_CAMPAIGNS: {
      const emailDetails = activity.details as EmailCampaignsDetails;
      return `Sent ${emailDetails.emails_sent} emails in "${emailDetails.campaign_name}" campaign`;
    }
    case ActivityCategory.PROMOTIONAL_CREDITS: {
      const promoDetails = activity.details as PromotionalCreditsDetails;
      return `${promoDetails.promotion_name} - ${promoDetails.credits_added} promotional credits added`;
    }
    case ActivityCategory.PLAN_MANAGEMENT: {
      const planDetails = activity.details as PlanManagementDetails;
      return `Purchased ${planDetails.plan_name} - ${planDetails.features?.credits} credits added`;
    }
    case ActivityCategory.CREDIT_EXPIRATION: {
      const expiredDetails = activity.details as CreditExpirationDetails;
      return `${expiredDetails.credits_expired} credits expired - ${expiredDetails.expiry_reason}`;
    }
    default:
      return "Activity performed";
  }
};

const getCTAAction = (category: ActivityCategory): string => {
  switch (category) {
    case ActivityCategory.CONTACT_ENRICHMENT:
      return "View Lead";
    case ActivityCategory.LEAD_GENERATION:
      return "View Play";
    case ActivityCategory.BULK_OPERATIONS:
    case ActivityCategory.EMAIL_CAMPAIGNS:
      return "View Campaign";
    case ActivityCategory.PROMOTIONAL_CREDITS:
    case ActivityCategory.PLAN_MANAGEMENT:
    case ActivityCategory.CREDIT_EXPIRATION:
      return "View Billing";
    default:
      return "View Details";
  }
};

const getCTAUrl = (category: ActivityCategory, id: string): string => {
  switch (category) {
    case ActivityCategory.CONTACT_ENRICHMENT:
      return `/dashboard/lead/${id}`;
    case ActivityCategory.LEAD_GENERATION:
      return `/dashboard/`;
    case ActivityCategory.BULK_OPERATIONS:
    case ActivityCategory.EMAIL_CAMPAIGNS:
      return `/dashboard/crm/campaign/${id}`;
    case ActivityCategory.PROMOTIONAL_CREDITS:
    case ActivityCategory.PLAN_MANAGEMENT:
    case ActivityCategory.CREDIT_EXPIRATION:
      return SETTINGS_ROUTES.BILLING;
    default:
      return "#";
  }
};

const CreditHistory: React.FC = () => {
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>({ categories: [], creditTypes: [] });

  // Use paginated activities hook without server-side filtering
  const {
    data: activities,
    isLoading: loading,
    hasMore,
    ref: loadMoreRef,
  } = usePaginatedActivities({
    categories: [], // Load all categories, filter client-side
    types: [], // Load all types, filter client-side
  });

  // Transform API activities to ActivityWithUI
  const activitiesWithUI: ActivityWithUI[] = useMemo(() => {
    if (!activities) return [];

    return activities.map((activity: Activity, index: number) => ({
      ...activity,
      id: `activity-${index}`,
      categoryLabel: getCategoryLabel(activity.category),
      credits: calculateCredits(activity),
      description: generateDescription(activity),
      cta_action: getCTAAction(activity.category),
      cta_url: getCTAUrl(activity.category, `activity-${index}`),
    }));
  }, [activities]);

  // Get unique categories for filtering
  const categories = Array.from(new Set(activitiesWithUI.map((log) => log.categoryLabel)));

  // Helper function to determine credit change type
  const getCreditChangeType = (activity: ActivityWithUI): CreditChangeType => {
    switch (activity.type) {
      case ActivityType.BONUS:
      case ActivityType.PAID:
        return "bonus";
      case ActivityType.SPENT:
      case ActivityType.EXPIRED:
        return "spent";
      case ActivityType.FREE:
      default:
        return "free";
    }
  };

  // Apply client-side filtering for refined filtering experience
  const filteredLogs = useMemo(() => {
    return activitiesWithUI.filter((log) => {
      const categoryMatch = filters.categories.length === 0 || filters.categories.includes(log.categoryLabel);
      const creditTypeMatch =
        filters.creditTypes.length === 0 || filters.creditTypes.includes(getCreditChangeType(log));
      return categoryMatch && creditTypeMatch;
    });
  }, [activitiesWithUI, filters]);

  // Group logs by date for timeline display
  const groupedLogs = useMemo(() => {
    const groups: { [key: string]: typeof filteredLogs } = {};

    filteredLogs.forEach((log) => {
      const date = new Date(log.created_at);
      const today = new Date();
      const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
      const oneWeekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      const oneMonthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

      let groupKey: string;

      if (date.toDateString() === today.toDateString()) {
        groupKey = "Today";
      } else if (date.toDateString() === yesterday.toDateString()) {
        groupKey = "Yesterday";
      } else if (date >= oneWeekAgo) {
        groupKey = `${Math.ceil((today.getTime() - date.getTime()) / (24 * 60 * 60 * 1000))} days ago`;
      } else if (date >= oneMonthAgo) {
        groupKey = `${Math.ceil((today.getTime() - date.getTime()) / (7 * 24 * 60 * 60 * 1000))} weeks ago`;
      } else {
        groupKey = `${Math.ceil((today.getTime() - date.getTime()) / (30 * 24 * 60 * 60 * 1000))} months ago`;
      }

      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(log);
    });

    // Sort each group by time (newest first)
    Object.keys(groups).forEach((key) => {
      groups[key].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    });

    return groups;
  }, [filteredLogs]);

  // Handle filter changes
  const toggleCategoryFilter = (category: string) => {
    setFilters((prev) => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter((c) => c !== category)
        : [...prev.categories, category],
    }));
  };

  const toggleCreditTypeFilter = (type: CreditChangeType) => {
    setFilters((prev) => ({
      ...prev,
      creditTypes: prev.creditTypes.includes(type)
        ? prev.creditTypes.filter((t) => t !== type)
        : [...prev.creditTypes, type],
    }));
  };

  const clearAllFilters = () => {
    setFilters({ categories: [], creditTypes: [] });
  };

  const toggleCard = (cardId: string) => {
    setExpandedCard(expandedCard === cardId ? null : cardId);
  };

  const getIcon = (categoryLabel: string) => {
    switch (categoryLabel) {
      case "Lead Generation":
        return <Users />;
      case "Contact Enrichment":
        return <Search />;
      case "Bulk Operations":
        return <Mail />;
      case "Email Campaigns":
        return <Linkedin />;
      case "Plan Management":
        return <CreditCard />;
      case "Promotional Credits":
        return <Gift />;
      case "Credit Expiration":
        return <Clock />;
      default:
        return <ActivityIcon />;
    }
  };

  if (loading) {
    return (
      <div className={styles.demoContainer}>
        <div className={styles.loadingState}>
          <div className={styles.loadMoreSpinner}>
            <Calendar className={styles.loadingIcon} />
            <span>Loading activity history...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.demoContainer}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <h1>Activity History</h1>
        <p className={styles.sectionDescription}>
          Track your team's credit usage, bonuses, and campaign activities over time.
        </p>
      </div>

      {/* Compact Filters Section */}
      <div className={styles.compactFiltersSection}>
        <div className={styles.compactFiltersHeader}>
          {(filters.categories.length > 0 || filters.creditTypes.length > 0) && (
            <button onClick={clearAllFilters} className={styles.clearFilters}>
              <X size={14} />
              Clear filters
            </button>
          )}
        </div>

        <div className={styles.compactFiltersRow}>
          {/* Category Filters */}
          <div className={styles.compactFilterGroup}>
            <span className={styles.compactFilterLabel}>Filter by Category</span>
            <div className={styles.filterTags}>
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => toggleCategoryFilter(category)}
                  className={`${styles.compactFilterTag} ${filters.categories.includes(category) ? styles.active : ""}`}
                >
                  {getIcon(category)}
                  <span>{category}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Credit Type Filters */}
          <div className={styles.compactFilterGroup}>
            <span className={styles.compactFilterLabel}>By Type</span>
            <div className={styles.filterTags}>
              <button
                onClick={() => toggleCreditTypeFilter("bonus")}
                className={`${styles.compactFilterTag} ${filters.creditTypes.includes("bonus") ? styles.active : ""}`}
              >
                <TrendingUp size={16} />
                <span>Bonus</span>
              </button>
              <button
                onClick={() => toggleCreditTypeFilter("spent")}
                className={`${styles.compactFilterTag} ${filters.creditTypes.includes("spent") ? styles.active : ""}`}
              >
                <TrendingDown size={16} />
                <span>Spent</span>
              </button>
              <button
                onClick={() => toggleCreditTypeFilter("free")}
                className={`${styles.compactFilterTag} ${filters.creditTypes.includes("free") ? styles.active : ""}`}
              >
                <Minus size={16} />
                <span>Free</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Timeline Section */}
      <div className={styles.timelineSection}>
        {Object.keys(groupedLogs).length === 0 ? (
          <div className={styles.emptyState}>
            <Filter size={48} className={styles.emptyIcon} />
            <h3>No activities found</h3>
            <p>Try adjusting your filters to see more results.</p>
          </div>
        ) : (
          <div className={styles.timelineContainer}>
            {Object.entries(groupedLogs).map(([timeGroup, logs]) => (
              <div key={timeGroup} className={styles.timelineGroup}>
                {/* Date Separator */}
                <div className={styles.dateSeparator}>
                  <div className={styles.dateLabel}>
                    <Calendar size={16} />
                    <span>{timeGroup}</span>
                  </div>
                  <div className={styles.dateStats}>
                    {logs.length} {logs.length === 1 ? "activity" : "activities"}
                  </div>
                </div>

                {/* Timeline Items */}
                <div className={styles.timelineItems}>
                  {logs.map((log, index) => {
                    const isExpanded = expandedCard === log.id;
                    const isLast = index === logs.length - 1;

                    return (
                      <div key={log.id} className={`${styles.timelineItem} ${isLast ? styles.lastItem : ""}`}>
                        {/* Timeline Line & Dot */}
                        <div className={styles.timelineLine} />
                        <div className={styles.timelineDot}>{getIcon(log.categoryLabel)}</div>

                        {/* Card - ActivityLogCard is the single source of truth, no duplicate header */}
                        <div className={styles.cardWrapper}>
                          <ActivityLogCard
                            activity={log}
                            isLast={isLast}
                            isExpandable
                            isExpanded={isExpanded}
                            onToggle={() => toggleCard(log.id)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Infinite scroll trigger */}
            {hasMore && (
              <div ref={loadMoreRef} className={styles.loadMoreTrigger}>
                <div className={styles.loadMoreSpinner}>
                  <Calendar size={16} className={styles.loadingIcon} />
                  <span>Loading older activities...</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer with Credits Info */}
      <div className={styles.footer}>
        <CreditsInfo />
      </div>
    </div>
  );
};

export default CreditHistory;
