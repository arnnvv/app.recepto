export const getCategoryIcon = (category: string): string => {
  const categoryLower = category.toLowerCase();

  // Special case for "All"
  if (categoryLower === "all") {
    return "fluent-emoji:card-file-box";
  }

  // Financial Events
  if (categoryLower.includes("financial") || categoryLower.includes("finance")) {
    return "fluent-emoji:money-bag";
  }

  // Competitor Relations
  if (categoryLower.includes("competitor") || categoryLower.includes("competition")) {
    return "fluent-emoji:crossed-swords";
  }

  // Product Signals
  if (categoryLower.includes("product") || categoryLower.includes("product signal")) {
    return "fluent-emoji:package";
  }

  // Talent Changes
  if (categoryLower.includes("talent") || categoryLower.includes("hiring") || categoryLower.includes("employee")) {
    return "fluent-emoji:briefcase";
  }

  // Geographic Expansion
  if (
    categoryLower.includes("geographic") ||
    categoryLower.includes("geography") ||
    categoryLower.includes("expansion")
  ) {
    return "fluent-emoji:globe-showing-americas";
  }

  // Event Participation
  if (categoryLower.includes("event") || categoryLower.includes("participation")) {
    return "fluent-emoji:admission-tickets";
  }

  // Vendor Dissatisfaction
  if (
    categoryLower.includes("vendor") ||
    categoryLower.includes("dissatisfaction") ||
    categoryLower.includes("supplier")
  ) {
    return "fluent-emoji:broken-heart";
  }

  // Development Activity
  if (categoryLower.includes("development") || categoryLower.includes("dev activity")) {
    return "fluent-emoji:hammer-and-wrench";
  }

  // Tech Adoption
  if (categoryLower.includes("tech") || categoryLower.includes("technology") || categoryLower.includes("adoption")) {
    return "fluent-emoji:mobile-phone";
  }

  // Market Dynamics (Chart)
  if (categoryLower.includes("market") || categoryLower.includes("dynamics")) {
    return "fluent-emoji:chart-increasing";
  }

  // Website Traffic
  if (categoryLower.includes("website") || categoryLower.includes("traffic")) {
    return "fluent-emoji:mouse";
  }

  // ICP Lookalike
  if (categoryLower.includes("icp") || categoryLower.includes("lookalike")) {
    return "fluent-emoji:busts-in-silhouette";
  }

  // Problem & Need Signals
  if (categoryLower.includes("problem") || categoryLower.includes("need") || categoryLower.includes("signal")) {
    return "fluent-emoji:red-question-mark";
  }

  // Strategic Changes
  if (categoryLower.includes("strategic") || categoryLower.includes("strategy")) {
    return "fluent-emoji:chess-pawn";
  }

  // Custom Plays
  if (categoryLower.includes("custom")) {
    return "fluent-emoji:magic-wand";
  }

  // Org Network
  if (categoryLower.includes("org") || categoryLower.includes("network")) {
    return "fluent-emoji:link";
  }

  // Default fallback
  return "fluent-emoji:star";
};

export const getCategoryIconColor = (category: string): string => {
  const categoryLower = category.toLowerCase();

  // Special case for "All"
  if (categoryLower === "all") {
    return "#6b7280"; // grey
  }

  // Financial Events
  if (categoryLower.includes("financial") || categoryLower.includes("finance")) {
    return "#10b981"; // green
  }

  // Competitor Relations
  if (categoryLower.includes("competitor") || categoryLower.includes("competition")) {
    return "#3b82f6"; // blue
  }

  // Product Signals
  if (categoryLower.includes("product") || categoryLower.includes("product signal")) {
    return "#8b5cf6"; // purple
  }

  // Talent Changes
  if (categoryLower.includes("talent") || categoryLower.includes("hiring") || categoryLower.includes("employee")) {
    return "#ec4899"; // pink
  }

  // Geographic Expansion
  if (
    categoryLower.includes("geographic") ||
    categoryLower.includes("geography") ||
    categoryLower.includes("expansion")
  ) {
    return "#06b6d4"; // cyan/teal
  }

  // Event Participation
  if (categoryLower.includes("event") || categoryLower.includes("participation")) {
    return "#f97316"; // orange
  }

  // Vendor Dissatisfaction
  if (
    categoryLower.includes("vendor") ||
    categoryLower.includes("dissatisfaction") ||
    categoryLower.includes("supplier")
  ) {
    return "#ef4444"; // red
  }

  // Development Activity
  if (categoryLower.includes("development") || categoryLower.includes("dev activity")) {
    return "#2563eb"; // dark blue
  }

  // Tech Adoption
  if (categoryLower.includes("tech") || categoryLower.includes("technology") || categoryLower.includes("adoption")) {
    return "#0ea5e9"; // light blue/sky
  }

  // Market Dynamics
  if (categoryLower.includes("market") || categoryLower.includes("dynamics")) {
    return "#14b8a6"; // teal
  }

  // Website Traffic
  if (categoryLower.includes("website") || categoryLower.includes("traffic")) {
    return "#f59e0b"; // amber
  }

  // ICP Lookalike
  if (categoryLower.includes("icp") || categoryLower.includes("lookalike")) {
    return "#d946ef"; // fuchsia
  }

  // Problem & Need Signals
  if (categoryLower.includes("problem") || categoryLower.includes("need") || categoryLower.includes("signal")) {
    return "#f59e0b"; // amber/orange
  }

  // Strategic Changes
  if (categoryLower.includes("strategic") || categoryLower.includes("strategy")) {
    return "#6366f1"; // indigo
  }

  // Custom Plays
  if (categoryLower.includes("custom")) {
    return "#eab308"; // yellow
  }

  // Org Network
  if (categoryLower.includes("org") || categoryLower.includes("network")) {
    return "#8b5cf6"; // purple
  }

  // Default fallback
  return "#6b7280"; // grey
};
