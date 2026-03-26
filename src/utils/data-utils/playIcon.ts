import {
  Activity,
  Award,
  BarChart,
  Bell,
  Box,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle,
  Cloud,
  Code,
  Compass,
  CreditCard,
  Database,
  DollarSign,
  Flag,
  GitBranch,
  Globe,
  Heart,
  Layers,
  LineChart,
  LucideIcon,
  Mail,
  Map,
  MessageSquare,
  Navigation,
  Package,
  Phone,
  PieChart,
  Rocket,
  Search,
  Settings,
  Share2,
  Shield,
  ShoppingCart,
  Star,
  Target,
  TrendingUp,
  UserPlus,
  Users,
  Wrench,
  Zap,
  Brain,
  WandSparkles,
  ShieldCheck,
} from "lucide-react";

/**
 * Returns the appropriate Lucide icon component based on the play title.
 * Uses keyword matching to determine the most relevant icon.
 *
 * @param title - The title of the play
 * @returns A LucideIcon component
 */
export const getIconForPlay = (title: string): LucideIcon => {
  const lowerTitle = title?.toLowerCase() || "Unknown";

  if (lowerTitle.includes("growth") || lowerTitle.includes("expand") || lowerTitle.includes("scale")) return TrendingUp;
  if (lowerTitle.includes("trend") || lowerTitle.includes("rising")) return Activity;

  if (lowerTitle.includes("target") || lowerTitle.includes("goal") || lowerTitle.includes("focus")) return Target;
  if (lowerTitle.includes("launch") || lowerTitle.includes("start") || lowerTitle.includes("begin")) return Rocket;

  if (
    lowerTitle.includes("team") ||
    lowerTitle.includes("people") ||
    lowerTitle.includes("staff") ||
    lowerTitle.includes("headcount") ||
    lowerTitle.includes("employee") ||
    lowerTitle.includes("lookalike")
  )
    return Users;
  if (lowerTitle?.includes("hire") || lowerTitle?.includes("hiring") || lowerTitle?.includes("recruit"))
    return UserPlus;
  if (lowerTitle?.includes("executive") || lowerTitle?.includes("leader") || title?.includes("CEO")) return Award;

  if (
    lowerTitle?.includes("sales") ||
    lowerTitle?.includes("fund") ||
    lowerTitle?.includes("investment") ||
    lowerTitle?.includes("equity") ||
    lowerTitle?.includes("investment") ||
    lowerTitle?.includes("revenue") ||
    lowerTitle?.includes("sell")
  )
    return DollarSign;
  if (lowerTitle?.includes("deal") || lowerTitle?.includes("contract") || lowerTitle?.includes("purchase"))
    return CreditCard;
  if (lowerTitle?.includes("compliance") || lowerTitle?.includes("regulatory")) return ShieldCheck;
  if (lowerTitle?.includes("pipeline") || lowerTitle?.includes("funnel")) return LineChart;

  if (lowerTitle?.includes("outreach") || lowerTitle?.includes("contact")) return Mail;
  if (lowerTitle?.includes("engage") || lowerTitle?.includes("engagement")) return MessageSquare;

  if (lowerTitle?.includes("tech") || lowerTitle?.includes("software") || lowerTitle?.includes("saas")) return Code;
  if (lowerTitle?.includes("cloud") || lowerTitle?.includes("infrastructure")) return Cloud;
  if (lowerTitle?.includes("data") || lowerTitle?.includes("analytics")) return Database;
  if (lowerTitle?.includes("tool") || lowerTitle?.includes("solution")) return Wrench;
  if (title?.includes("AI") || lowerTitle?.includes("chatbot") || lowerTitle?.includes("assistant")) return Brain;

  if (lowerTitle?.includes("product") || lowerTitle?.includes("service")) return Package;
  if (lowerTitle?.includes("ecommerce") || lowerTitle?.includes("shop") || lowerTitle?.includes("store"))
    return ShoppingCart;
  if (lowerTitle?.includes("website") || title?.includes("Web")) return Globe;

  if (lowerTitle?.includes("performance") || lowerTitle?.includes("metric") || lowerTitle?.includes("kpi"))
    return PieChart;
  if (lowerTitle?.includes("report") || lowerTitle?.includes("insight") || lowerTitle?.includes("analysis"))
    return BarChart;

  if (lowerTitle?.includes("call") || lowerTitle?.includes("phone") || lowerTitle?.includes("contact")) return Phone;
  if (lowerTitle?.includes("meet") || lowerTitle?.includes("schedule") || lowerTitle?.includes("appointment"))
    return Calendar;
  if (
    lowerTitle?.includes("message") ||
    lowerTitle?.includes("convers") ||
    lowerTitle?.includes("text") ||
    lowerTitle?.includes("chat")
  )
    return MessageSquare;

  if (lowerTitle?.includes("success") || lowerTitle?.includes("win") || lowerTitle?.includes("achieve")) return Star;
  if (lowerTitle?.includes("quality") || lowerTitle?.includes("premium") || lowerTitle?.includes("excellence"))
    return Shield;
  if (lowerTitle?.includes("complete") || lowerTitle?.includes("done") || lowerTitle?.includes("finish"))
    return CheckCircle;

  if (lowerTitle?.includes("search") || lowerTitle?.includes("find") || lowerTitle?.includes("discover")) return Search;
  if (lowerTitle?.includes("explore") || lowerTitle?.includes("navigate")) return Compass;

  if (lowerTitle?.includes("global") || lowerTitle?.includes("international") || lowerTitle?.includes("worldwide"))
    return Globe;
  if (lowerTitle?.includes("network") || lowerTitle?.includes("connect")) return GitBranch;
  if (lowerTitle?.includes("partner") || lowerTitle?.includes("collaboration")) return Share2;
  if (
    lowerTitle?.includes("market") ||
    lowerTitle?.includes("campaign") ||
    lowerTitle?.includes("advert") ||
    lowerTitle?.includes("rapid-growth")
  )
    return Zap;

  if (lowerTitle?.includes("event") || lowerTitle?.includes("conference") || lowerTitle?.includes("summit"))
    return Flag;
  if (lowerTitle?.includes("update") || lowerTitle?.includes("news") || lowerTitle?.includes("announcement"))
    return Bell;

  if (lowerTitle?.includes("setting") || lowerTitle?.includes("config") || lowerTitle?.includes("setup"))
    return Settings;
  if (lowerTitle?.includes("customize") || lowerTitle?.includes("build")) return Wrench;

  if (lowerTitle?.includes("organize") || lowerTitle?.includes("structure")) return Layers;
  if (lowerTitle?.includes("location") || lowerTitle?.includes("region") || lowerTitle?.includes("territory"))
    return Map;

  if (lowerTitle?.includes("new") || lowerTitle?.includes("recent")) return Star;
  if (lowerTitle?.includes("lead") || lowerTitle?.includes("prospect")) return Target;

  if (lowerTitle?.includes("energy") || lowerTitle?.includes("boost") || lowerTitle?.includes("spark")) return Zap;
  if (lowerTitle?.includes("community") || lowerTitle?.includes("social")) return Heart;
  if (lowerTitle?.includes("share") || lowerTitle?.includes("referral")) return Share2;
  if (lowerTitle?.includes("navigation") || lowerTitle?.includes("direction")) return Navigation;
  if (lowerTitle?.includes("logistics") || lowerTitle?.includes("supply")) return Box;
  if (lowerTitle?.includes("custom")) return WandSparkles;
  if (lowerTitle?.includes("business") || lowerTitle?.includes("b2b")) return Briefcase;

  if (lowerTitle?.includes("company") || lowerTitle?.includes("companies") || lowerTitle?.includes("enterprise"))
    return Building2;

  return Briefcase;
};

export const getVariableColorStyle = (variableName: string, variableColorStyles: string[]): string => {
  let hash = 0;
  for (let i = 0; i < variableName.length; i++) {
    hash = (hash << 5) - hash + variableName.charCodeAt(i);
    hash = hash & hash;
  }
  const index = Math.abs(hash) % variableColorStyles.length;
  return variableColorStyles[index];
};
