import {
  CreditHistory,
  CreditActionType,
  LeadGenerationMetadata,
  EnrichmentMetadata,
  ScoutMetadata,
  CampaignMetadata,
  PlanMetadata,
  ExpirationMetadata,
  RelatedEntityType,
} from "../app/types/model/base";
import { CreditStatusEnum } from "./constants/enums";

// Rich display info for log cards
export interface LogCardDisplayInfo {
  icon: string; // Lucide icon name
  title: string;
  description: string;
  actionLabel: string; // "Lead Generated", "Email Found", etc.
  isPositive: boolean; // true for credit additions/free actions, false for deductions
  ctaText?: string;
  ctaUrl?: string;
  badgeText?: string; // "Free", "50% Off", etc.
  badgeVariant?: "success" | "warning" | "info" | "secondary";
}

/**
 * Generates human-readable description for credit history log
 */
export function generateLogDescription(log: CreditHistory): string {
  const { action, metadata, type } = log;

  // Handle new action-based logs
  if (action) {
    switch (action) {
      case CreditActionType.BULK_LEADS_GENERATED: {
        const meta = metadata as LeadGenerationMetadata;
        return `Generated ${meta?.leads_count || 0} leads${meta?.play_name ? ` from play "${meta.play_name}"` : ""}`;
      }

      case CreditActionType.PLAY_LEADS_GENERATED: {
        const meta = metadata as LeadGenerationMetadata;
        return `Generated ${meta?.leads_count || 0} leads from play "${meta?.play_name || "Untitled Play"}"`;
      }

      case CreditActionType.EMAIL_ENRICHMENT: {
        const emailMeta = metadata as EnrichmentMetadata;
        return `Found email for ${emailMeta?.lead_name || "contact"}${emailMeta?.company ? ` at ${emailMeta.company}` : ""}`;
      }

      case CreditActionType.LINKEDIN_ENRICHMENT: {
        const linkedinMeta = metadata as EnrichmentMetadata;
        return `Found LinkedIn profile for ${linkedinMeta?.lead_name || "contact"}${linkedinMeta?.company ? ` at ${linkedinMeta.company}` : ""}`;
      }

      case CreditActionType.EMAIL_LINKEDIN_ENRICHMENT: {
        const bothMeta = metadata as EnrichmentMetadata;
        return `Found email & LinkedIn for ${bothMeta?.lead_name || "contact"}${bothMeta?.company ? ` at ${bothMeta.company}` : ""}`;
      }

      case CreditActionType.FULL_CONTACT_ENRICHMENT: {
        const fullMeta = metadata as EnrichmentMetadata;
        return `Complete enrichment for ${fullMeta?.lead_name || "contact"}${fullMeta?.company ? ` at ${fullMeta.company}` : ""}`;
      }

      case CreditActionType.SCOUT_BULK_ENRICHMENT: {
        const scoutMeta = metadata as ScoutMetadata;
        return `Scout enrichment: ${scoutMeta?.emails_found || 0} emails, ${scoutMeta?.linkedins_found || 0} LinkedIns found (${scoutMeta?.discount_percentage || 50}% off)`;
      }

      case CreditActionType.EMAIL_CAMPAIGN_SENT: {
        const campaignMeta = metadata as CampaignMetadata;
        return `Sent email campaign "${campaignMeta?.campaign_name || "Untitled"}" to ${campaignMeta?.recipients_count || 0} recipients`;
      }

      case CreditActionType.PLAN_PURCHASE: {
        const planMeta = metadata as PlanMetadata;
        return `Purchased ${planMeta?.plan_name || "plan"} - ${planMeta?.credits_added || 0} credits added`;
      }

      case CreditActionType.PROMOTIONAL_CREDITS:
        return `Promotional credits added`;

      case CreditActionType.CREDITS_EXPIRED: {
        const expMeta = metadata as ExpirationMetadata;
        return `${expMeta?.expired_credits || Math.abs(log.credits)} credits expired`;
      }

      default:
        return `Credit ${action.toLowerCase().replace(/_/g, " ")}`;
    }
  }

  // Fallback to type-based descriptions for legacy logs
  switch (type) {
    case CreditStatusEnum.FREE:
      return `Free action - ${Math.abs(log.credits)} credit value`;
    case CreditStatusEnum.REDEEMED:
      return `${Math.abs(log.credits)} credit${Math.abs(log.credits) !== 1 ? "s" : ""} used`;
    case CreditStatusEnum.PAID:
      return `${log.credits} credit${log.credits !== 1 ? "s" : ""} added`;
    case CreditStatusEnum.EXPIRED:
      return `${Math.abs(log.credits)} credit${Math.abs(log.credits) !== 1 ? "s" : ""} expired`;
    default:
      return "Credit activity";
  }
}

/**
 * Generates CTA information for log cards
 */
export function generateCTAInfo(log: CreditHistory): { text?: string; url?: string } {
  if (log.cta_action && log.cta_url) {
    return { text: log.cta_action, url: log.cta_url };
  }

  // Auto-generate CTA based on related entity
  if (log.related_entity_type && log.related_entity_id) {
    switch (log.related_entity_type) {
      case RelatedEntityType.LEAD:
        return {
          text: "View Lead",
          url: `/leads/${log.related_entity_id}`,
        };
      case RelatedEntityType.PLAY:
        return {
          text: "View Play",
          url: `/plays/${log.related_entity_id}`,
        };
      case RelatedEntityType.CAMPAIGN:
        return {
          text: "View Campaign",
          url: `/campaigns/${log.related_entity_id}`,
        };
      case RelatedEntityType.PLAN:
        return {
          text: "View Plan",
          url: `/billing/plans`,
        };
      case RelatedEntityType.CONTACT:
        return {
          text: "View Contact",
          url: `/contacts/${log.related_entity_id}`,
        };
    }
  }

  return {};
}

/**
 * Gets complete display information for rich log card
 */
export function getCardDisplayInfo(log: CreditHistory): LogCardDisplayInfo {
  const description = generateLogDescription(log);
  const { text: ctaText, url: ctaUrl } = generateCTAInfo(log);

  // Determine if this is a positive action (credits gained or free)
  const isPositive = log.credits >= 0 || log.type === CreditStatusEnum.FREE;

  // Get action-specific display info
  if (log.action) {
    switch (log.action) {
      case CreditActionType.BULK_LEADS_GENERATED:
      case CreditActionType.PLAY_LEADS_GENERATED:
        return {
          icon: "Users",
          title: "Leads Found",
          description,
          actionLabel: "Lead Generation",
          isPositive: true,
          ctaText,
          ctaUrl,
          badgeText: "Free",
          badgeVariant: "success",
        };

      case CreditActionType.EMAIL_ENRICHMENT:
        return {
          icon: "Mail",
          title: "Email Found",
          description,
          actionLabel: "Email Enrichment",
          isPositive: false,
          ctaText,
          ctaUrl,
        };

      case CreditActionType.LINKEDIN_ENRICHMENT:
        return {
          icon: "Linkedin",
          title: "LinkedIn Found",
          description,
          actionLabel: "LinkedIn Enrichment",
          isPositive: false,
          ctaText,
          ctaUrl,
        };

      case CreditActionType.EMAIL_LINKEDIN_ENRICHMENT:
        return {
          icon: "UserCheck",
          title: "Email & LinkedIn Found",
          description,
          actionLabel: "Full Enrichment",
          isPositive: false,
          ctaText,
          ctaUrl,
        };

      case CreditActionType.SCOUT_BULK_ENRICHMENT: {
        const scoutMeta = log.metadata as ScoutMetadata;
        return {
          icon: "Search",
          title: "Scout Enrichment",
          description,
          actionLabel: "Bulk Enrichment",
          isPositive: false,
          ctaText,
          ctaUrl,
          badgeText: `${scoutMeta?.discount_percentage || 50}% Off`,
          badgeVariant: "warning",
        };
      }

      case CreditActionType.EMAIL_CAMPAIGN_SENT:
        return {
          icon: "Send",
          title: "Email Campaign Sent",
          description,
          actionLabel: "Email Marketing",
          isPositive: true,
          ctaText,
          ctaUrl,
          badgeText: "Free",
          badgeVariant: "success",
        };

      case CreditActionType.PLAN_PURCHASE:
        return {
          icon: "CreditCard",
          title: "Plan Purchased",
          description,
          actionLabel: "Credit Addition",
          isPositive: true,
          ctaText,
          ctaUrl,
          badgeText: "Paid",
          badgeVariant: "info",
        };

      case CreditActionType.PROMOTIONAL_CREDITS:
        return {
          icon: "Gift",
          title: "Bonus Credits",
          description,
          actionLabel: "Promotional",
          isPositive: true,
          ctaText,
          ctaUrl,
          badgeText: "Bonus",
          badgeVariant: "success",
        };

      case CreditActionType.CREDITS_EXPIRED:
        return {
          icon: "Clock",
          title: "Credits Expired",
          description,
          actionLabel: "Expiration",
          isPositive: false,
          ctaText,
          ctaUrl,
          badgeText: "Expired",
          badgeVariant: "secondary",
        };
    }
  }

  // Fallback display info for legacy logs
  const iconMap: Record<CreditStatusEnum, string> = {
    [CreditStatusEnum.FREE]: "Gift",
    [CreditStatusEnum.REDEEMED]: "Minus",
    [CreditStatusEnum.PAID]: "Plus",
    [CreditStatusEnum.EXPIRED]: "Clock",
  };

  const titleMap: Record<CreditStatusEnum, string> = {
    [CreditStatusEnum.FREE]: "Free Action",
    [CreditStatusEnum.REDEEMED]: "Credits Used",
    [CreditStatusEnum.PAID]: "Credits Added",
    [CreditStatusEnum.EXPIRED]: "Credits Expired",
  };

  return {
    icon: iconMap[log.type] || "Activity",
    title: titleMap[log.type] || "Credit Activity",
    description,
    actionLabel: log.type,
    isPositive,
    ctaText,
    ctaUrl,
  };
}

/**
 * Helper to create rich log entries for different actions
 */
export class CreditLogBuilder {
  // Lead Generation (Free actions)
  static leadGeneration(leadsCount: number, playName?: string, playId?: string): CreditHistory {
    return {
      type: CreditStatusEnum.FREE,
      credits: 0,
      created_at: new Date().toISOString(),
      action: CreditActionType.BULK_LEADS_GENERATED,
      description: `Generated ${leadsCount} leads${playName ? ` from "${playName}"` : ""}`,
      metadata: {
        leads_count: leadsCount,
        play_name: playName,
        play_id: playId,
      } as LeadGenerationMetadata,
      related_entity_type: playId ? RelatedEntityType.PLAY : undefined,
      related_entity_id: playId,
    };
  }

  // Single Lead Enrichment
  static leadEnrichment(
    leadName: string,
    leadId: string,
    enrichmentType: "email" | "linkedin" | "both" | "full",
    company?: string
  ): CreditHistory {
    const actionMap = {
      email: CreditActionType.EMAIL_ENRICHMENT,
      linkedin: CreditActionType.LINKEDIN_ENRICHMENT,
      both: CreditActionType.EMAIL_LINKEDIN_ENRICHMENT,
      full: CreditActionType.FULL_CONTACT_ENRICHMENT,
    };

    return {
      type: CreditStatusEnum.REDEEMED,
      credits: -1,
      created_at: new Date().toISOString(),
      action: actionMap[enrichmentType],
      metadata: {
        lead_name: leadName,
        lead_id: leadId,
        company,
        email_found: enrichmentType === "email" || enrichmentType === "both" || enrichmentType === "full",
        linkedin_found: enrichmentType === "linkedin" || enrichmentType === "both" || enrichmentType === "full",
      } as EnrichmentMetadata,
      related_entity_type: RelatedEntityType.LEAD,
      related_entity_id: leadId,
    };
  }

  // Email Campaign
  static emailCampaign(campaignName: string, emailCount: number, campaignId?: string): CreditHistory {
    return {
      type: CreditStatusEnum.REDEEMED,
      credits: 0, // Email campaigns are typically free
      created_at: new Date().toISOString(),
      action: CreditActionType.EMAIL_CAMPAIGN_SENT,
      description: `Sent ${emailCount} emails in ${campaignName}`,
      metadata: {
        campaign_name: campaignName,
        email_count: emailCount,
        campaign_id: campaignId,
      },
      cta_action: "View Campaign",
      cta_url: campaignId ? `/campaigns/${campaignId}` : undefined,
      related_entity_type: RelatedEntityType.CAMPAIGN,
      related_entity_id: campaignId,
    };
  }

  // Plan Purchase
  static planPurchase(
    planName: string,
    credits: number,
    amount: number,
    billingCycle: string,
    planId?: string
  ): CreditHistory {
    return {
      type: CreditStatusEnum.PAID,
      credits: credits,
      created_at: new Date().toISOString(),
      action: CreditActionType.PLAN_PURCHASE,
      description: `Purchased ${planName} - ${credits} credits added`,
      metadata: {
        plan_name: planName,
        credits_added: credits,
        amount_paid: amount,
        billing_cycle: billingCycle,
        plan_id: planId,
      },
      cta_action: "View Plan",
      cta_url: planId ? `/billing/plans/${planId}` : "/billing",
      related_entity_type: RelatedEntityType.PLAN,
      related_entity_id: planId,
    };
  }

  static promotionalCredits(credits: number, promoName: string, expiresAt?: Date, promoCode?: string): CreditHistory {
    return {
      type: CreditStatusEnum.REDEEMED,
      credits: credits,
      created_at: new Date().toISOString(),
      expires_at: expiresAt?.toISOString(),
      action: CreditActionType.PROMOTIONAL_CREDITS,
      description: `${promoName} - ${credits} promotional credits added`,
      metadata: {
        promo_name: promoName,
        promo_code: promoCode,
        credits_added: credits,
        expires_at: expiresAt?.toISOString(),
        is_promotional: true,
      },
      cta_action: "View Billing",
      cta_url: "/billing",
      related_entity_type: RelatedEntityType.PLAN,
    };
  }

  static creditExpiration(credits: number, reason: string, originalExpiryDate?: Date): CreditHistory {
    return {
      type: CreditStatusEnum.EXPIRED,
      credits: -credits,
      created_at: new Date().toISOString(),
      action: CreditActionType.CREDITS_EXPIRED,
      description: `${credits} credits expired - ${reason}`,
      metadata: {
        expired_credits: credits,
        expiration_reason: reason,
        original_expiry_date: originalExpiryDate?.toISOString(),
        is_automatic: true,
      },
      cta_action: "View Billing",
      cta_url: "/billing",
      related_entity_type: RelatedEntityType.PLAN,
    };
  }

  // Scout Bulk Enrichment
  static scoutEnrichment(
    playName: string,
    totalLeads: number,
    emailsFound: number,
    linkedinsFound: number,
    creditsUsed: number,
    discountPercentage: number,
    playId?: string
  ): CreditHistory {
    return {
      type: CreditStatusEnum.REDEEMED,
      credits: -creditsUsed,
      created_at: new Date().toISOString(),
      action: CreditActionType.SCOUT_BULK_ENRICHMENT,
      description: `Scout found contacts for ${totalLeads} leads in ${playName}`,
      metadata: {
        play_name: playName,
        total_leads: totalLeads,
        emails_found: emailsFound,
        linkedins_found: linkedinsFound,
        credits_used: creditsUsed,
        discount_percentage: discountPercentage,
        savings: Math.round((creditsUsed * discountPercentage) / 100),
        play_id: playId,
      },
      cta_action: "View Play",
      cta_url: playId ? `/plays/${playId}` : undefined,
      related_entity_type: RelatedEntityType.PLAY,
      related_entity_id: playId,
    };
  }
}
