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

/**
 * Helper class to create Activity objects that match the new API structure
 */
export class ActivityBuilder {
  /**
   * Creates a Contact Enrichment activity
   */
  static contactEnrichment(
    prospectName: string,
    companyName: string,
    leadId: string,
    enrichmentStatus: {
      email: "Enriched" | "Not Enriched";
      phone: "Enriched" | "Not Enriched";
      linkedin: "Enriched" | "Not Enriched";
    },
    requestedBy: string = "admin@recepto.ai"
  ): Activity {
    return {
      type: ActivityType.SPENT,
      category: ActivityCategory.CONTACT_ENRICHMENT,
      details: {
        prospect_name: prospectName,
        company_name: companyName,
        lead_id: leadId,
        enrichment_status: enrichmentStatus,
        requested_by: requestedBy,
      } as ContactEnrichmentDetails,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  /**
   * Creates a Lead Generation activity
   */
  static leadGeneration(leadsAdded: number, playName: string): Activity {
    return {
      type: ActivityType.FREE,
      category: ActivityCategory.LEAD_GENERATION,
      details: {
        leads_added: leadsAdded,
        play_name: playName,
      } as LeadGenerationDetails,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  /**
   * Creates a Bulk Operations activity
   */
  static bulkOperations(
    campaignName: string,
    totalLeads: number,
    ctaOverview: { email: number; phone: number; linkedin: number },
    creditsOverview: { used: number; saved: number; discount_percent: number }
  ): Activity {
    return {
      type: ActivityType.SPENT,
      category: ActivityCategory.BULK_OPERATIONS,
      details: {
        campaign_name: campaignName,
        total_leads: totalLeads,
        cta_overview: ctaOverview,
        credits_overview: creditsOverview,
      } as BulkOperationsDetails,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  /**
   * Creates an Email Campaign activity
   */
  static emailCampaign(campaignName: string, emailsSent: number, campaignId: string): Activity {
    return {
      type: ActivityType.FREE,
      category: ActivityCategory.EMAIL_CAMPAIGNS,
      details: {
        campaign_name: campaignName,
        emails_sent: emailsSent,
        campaign_id: campaignId,
      } as EmailCampaignsDetails,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  /**
   * Creates a Promotional Credits activity
   */
  static promotionalCredits(
    creditsAdded: number,
    promotionName: string,
    promotionCode: string,
    expiresAt: string
  ): Activity {
    return {
      type: ActivityType.BONUS,
      category: ActivityCategory.PROMOTIONAL_CREDITS,
      details: {
        credits_added: creditsAdded,
        expires_at: expiresAt,
        promotion_name: promotionName,
        promotion_code: promotionCode,
      } as PromotionalCreditsDetails,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  /**
   * Creates a Plan Management activity
   */
  static planManagement(
    planName: string,
    creditsAdded: number,
    amount: number,
    currency: string,
    billingCycle: string,
    nextBillingDate: string
  ): Activity {
    return {
      type: ActivityType.PAID,
      category: ActivityCategory.PLAN_MANAGEMENT,
      details: {
        plan_name: planName,
        features: { credits: creditsAdded },
        amount,
        currency,
        billing_cycle: billingCycle,
        next_billing_date: nextBillingDate,
      } as PlanManagementDetails,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }

  /**
   * Creates a Credit Expiration activity
   */
  static creditExpiration(creditsExpired: number, expiryReason: string, remainingCredits: number): Activity {
    return {
      type: ActivityType.EXPIRED,
      category: ActivityCategory.CREDIT_EXPIRATION,
      details: {
        credits_expired: creditsExpired,
        expiry_reason: expiryReason,
        remaining_credits: remainingCredits,
      } as CreditExpirationDetails,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }
}

/**
 * Utility functions for working with activities
 */
export class ActivityUtils {
  /**
   * Calculates credit impact from an activity
   */
  static getCreditImpact(activity: Activity): number {
    switch (activity.category) {
      case ActivityCategory.CONTACT_ENRICHMENT:
        // Contact enrichment typically costs 1 credit
        return -1;

      case ActivityCategory.BULK_OPERATIONS: {
        const bulkDetails = activity.details as BulkOperationsDetails;
        return -bulkDetails.credits_overview.used;
      }

      case ActivityCategory.PROMOTIONAL_CREDITS: {
        const promoDetails = activity.details as PromotionalCreditsDetails;
        return promoDetails.credits_added;
      }

      case ActivityCategory.PLAN_MANAGEMENT: {
        const planDetails = activity.details as PlanManagementDetails;
        return planDetails.features.credits;
      }

      case ActivityCategory.CREDIT_EXPIRATION: {
        const expDetails = activity.details as CreditExpirationDetails;
        return -expDetails.credits_expired;
      }

      case ActivityCategory.LEAD_GENERATION:
      case ActivityCategory.EMAIL_CAMPAIGNS:
      default:
        // These are typically free activities
        return 0;
    }
  }

  /**
   * Generates a human-readable description for an activity
   */
  static getDescription(activity: Activity): string {
    switch (activity.category) {
      case ActivityCategory.CONTACT_ENRICHMENT: {
        const enrichDetails = activity.details as ContactEnrichmentDetails;
        return `Found contact details for ${enrichDetails.prospect_name} at ${enrichDetails.company_name}`;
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
        return `Purchased ${planDetails.plan_name} - ${planDetails.features.credits} credits added`;
      }

      case ActivityCategory.CREDIT_EXPIRATION: {
        const expDetails = activity.details as CreditExpirationDetails;
        return `${expDetails.credits_expired} credits expired - ${expDetails.expiry_reason}`;
      }

      default:
        return "Activity performed";
    }
  }

  /**
   * Gets the category display name
   */
  static getCategoryDisplayName(category: ActivityCategory): string {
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
        return "Unknown";
    }
  }

  /**
   * Filters activities by type
   */
  static filterByType(activities: Activity[], type: ActivityType): Activity[] {
    return activities.filter((activity) => activity.type === type);
  }

  /**
   * Filters activities by category
   */
  static filterByCategory(activities: Activity[], category: ActivityCategory): Activity[] {
    return activities.filter((activity) => activity.category === category);
  }

  /**
   * Groups activities by date
   */
  static groupByDate(activities: Activity[]): Record<string, Activity[]> {
    const groups: Record<string, Activity[]> = {};

    activities.forEach((activity) => {
      const date = new Date(activity.created_at).toDateString();
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(activity);
    });

    return groups;
  }
}
