import {
  Briefcase,
  MapPin,
  Users,
  Award,
  Filter,
  Target,
  FileText,
  Factory,
  DollarSign,
  Building,
  Users2,
} from "lucide-react";

import { LucideIcon } from "lucide-react";

export const getFilterIcon = (filter: { title: string }): LucideIcon => {
  const titleLower = filter.title.toLowerCase();

  // Company-related filters
  if (titleLower.includes("company size") || titleLower.includes("employee size") || titleLower.includes("employees")) {
    return Users;
  }
  if (titleLower.includes("company type") || titleLower.includes("organization type")) {
    return Building;
  }
  if (
    titleLower.includes("funding stage") ||
    titleLower.includes("funding") ||
    titleLower.includes("investment stage")
  ) {
    return DollarSign;
  }
  if (titleLower.includes("industry") || titleLower.includes("industries") || titleLower.includes("sector")) {
    return Factory;
  }
  if (
    titleLower.includes("client focus") ||
    titleLower.includes("customer focus") ||
    titleLower.includes("target market")
  ) {
    return Target;
  }

  // Location-related
  if (
    titleLower.includes("location") ||
    titleLower.includes("country") ||
    titleLower.includes("region") ||
    titleLower.includes("geography")
  ) {
    return MapPin;
  }

  // Description/Text fields
  if (titleLower.includes("description") || titleLower.includes("notes") || titleLower.includes("summary")) {
    return FileText;
  }

  // Job/Title/Role related
  if (
    titleLower.includes("job") ||
    titleLower.includes("title") ||
    titleLower.includes("role") ||
    titleLower.includes("position")
  ) {
    return Briefcase;
  }

  // Management/Seniority related
  if (
    titleLower.includes("management") ||
    titleLower.includes("level") ||
    titleLower.includes("seniority") ||
    titleLower.includes("senior")
  ) {
    return Award;
  }

  // Department/Function related
  if (titleLower.includes("department") || titleLower.includes("function") || titleLower.includes("division")) {
    return Users2;
  }

  // Default fallback
  return Filter;
};
