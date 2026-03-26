import { ConditionGroup, Condition, Segment } from "./types";
import { HubSpotFilterBranch, HubSpotFilter, HubSpotFilterOperation, HubSpotSegment } from "@services/api/backend/crm";

/**
 * Maps UI operator strings to API operator constants
 */
export const mapOperatorToApi = (operator: string): string => {
  const operatorMap: Record<string, string> = {
    "is equal to": "IS_EQUAL_TO",
    "is not equal to": "IS_NOT_EQUAL_TO",
    "is known": "HAS_PROPERTY",
    "is unknown": "NOT_HAS_PROPERTY",
  };

  return operatorMap[operator] || "IS_EQUAL_TO";
};

/**
 * Maps API operator constants to UI operator strings
 */
export const mapOperatorFromApi = (operator: string): string => {
  const operatorMap: Record<string, string> = {
    IS_EQUAL_TO: "is equal to",
    IS_NOT_EQUAL_TO: "is not equal to",
    HAS_PROPERTY: "is known",
    NOT_HAS_PROPERTY: "is unknown",
  };

  return operatorMap[operator] || "is equal to";
};

/**
 * Converts a Condition to HubSpotFilter
 */
const conditionToFilter = (condition: Condition): HubSpotFilter | null => {
  const apiOperator = mapOperatorToApi(condition.operator);

  if (!condition.property || condition.values.length === 0) {
    // For "is known" and "is unknown", values can be empty
    if (condition.operator === "is known" || condition.operator === "is unknown") {
      const operation: HubSpotFilterOperation = {
        operator: apiOperator,
        values: [],
        operationType: "STRING",
      };

      return {
        filterType: "PROPERTY",
        property: condition.property,
        operation,
      };
    }
    return null;
  }

  // Determine operationType based on operator
  // IS_EQUAL_TO and IS_NOT_EQUAL_TO always use MULTISTRING (matching API payload structure)
  let operationType: HubSpotFilterOperation["operationType"] = "MULTISTRING";
  if (apiOperator === "HAS_PROPERTY" || apiOperator === "NOT_HAS_PROPERTY") {
    operationType = "STRING";
  }

  // Use all values in the array
  const operation: HubSpotFilterOperation = {
    operator: apiOperator,
    values: condition.values,
    operationType,
  };

  return {
    filterType: "PROPERTY",
    property: condition.property,
    operation,
  };
};

/**
 * Converts ConditionGroup[] (UI format) to HubSpotFilterBranch (API format)
 *
 * API Requirements:
 * - Root filter branch must be OR with filterBranches (not filters)
 * - Each nested branch must be AND with filters
 * - Group logic (AND/OR) in UI determines how conditions within a group are combined
 *   For OR groups, we need to split conditions into separate AND branches
 */
export const transformGroupsToFilterBranch = (groups: ConditionGroup[]): HubSpotFilterBranch => {
  if (groups.length === 0) {
    // Return empty filter branch structure that meets API requirements
    return {
      filterBranchType: "OR",
      filterBranches: [
        {
          filterBranchType: "AND",
          filters: [],
        },
      ],
    };
  }

  // Collect all filter branches from all groups
  const allFilterBranches: HubSpotFilterBranch[] = [];

  groups.forEach((group) => {
    const filters = group.conditions.map(conditionToFilter).filter((f): f is HubSpotFilter => f !== null);

    if (filters.length === 0) {
      // Skip empty groups
      return;
    }

    if (group.logic === "AND") {
      // AND group: all conditions become filters in a single AND branch
      allFilterBranches.push({
        filterBranchType: "AND",
        filters,
      });
    } else {
      // OR group: each condition becomes its own AND branch
      // This ensures each nested branch is AND as required by the API
      filters.forEach((filter) => {
        allFilterBranches.push({
          filterBranchType: "AND",
          filters: [filter],
        });
      });
    }
  });

  // If no valid branches, return a structure with one empty AND branch
  if (allFilterBranches.length === 0) {
    return {
      filterBranchType: "OR",
      filterBranches: [
        {
          filterBranchType: "AND",
          filters: [],
        },
      ],
    };
  }

  // Root must always be OR with filterBranches
  return {
    filterBranchType: "OR",
    filterBranches: allFilterBranches,
  };
};

/**
 * Converts HubSpotFilterBranch (API format) to ConditionGroup[] (UI format)
 */
export const transformFilterBranchToGroups = (filterBranch: HubSpotFilterBranch | undefined): ConditionGroup[] => {
  if (!filterBranch) {
    return [
      {
        id: Date.now().toString(),
        logic: "AND",
        conditions: [],
      },
    ];
  }

  // If it's a single branch with filters, convert directly
  if (filterBranch.filters && filterBranch.filters.length > 0) {
    const conditions: Condition[] = filterBranch.filters.map((filter) => ({
      property: filter.property,
      operator: mapOperatorFromApi(filter.operation.operator),
      values: filter.operation.values || [],
    }));

    return [
      {
        id: Date.now().toString(),
        logic: filterBranch.filterBranchType,
        conditions,
      },
    ];
  }

  // If it has filterBranches, convert each branch
  if (filterBranch.filterBranches && filterBranch.filterBranches.length > 0) {
    return filterBranch.filterBranches.map((branch, index) => {
      const conditions: Condition[] =
        branch.filters?.map((filter) => ({
          property: filter.property,
          operator: mapOperatorFromApi(filter.operation.operator),
          values: filter.operation.values || [],
        })) || [];

      return {
        id: `${Date.now()}-${index}`,
        logic: branch.filterBranchType,
        conditions,
      };
    });
  }

  // Empty branch
  return [
    {
      id: Date.now().toString(),
      logic: "AND",
      conditions: [],
    },
  ];
};

/**
 * Transforms API segment response to UI Segment format
 * Note: The segments list API doesn't include filter_branch, so we return empty groups
 * The filter_branch would need to be fetched separately if needed for editing
 */
export const transformApiSegmentToUI = (apiSegment: HubSpotSegment): Segment => {
  // The segments list response doesn't include filter_branch, so we return empty groups
  // If filter_branch is needed, it should be fetched separately when editing a segment
  const groups: ConditionGroup[] = [];

  // Get hs_list_size from direct property or additionalProperties
  const hsListSize = apiSegment.hs_list_size || apiSegment.additionalProperties?.hs_list_size;

  return {
    id: parseInt(apiSegment.listId, 10),
    name: apiSegment.name,
    groups,
    hs_list_size: hsListSize,
  };
};

/**
 * Transforms UI Segment format to API create request format
 */
export const transformUIToSegmentRequest = (
  segment: Omit<Segment, "id">
): {
  name: string;
  is_dynamic: boolean;
  filter_branch: HubSpotFilterBranch;
} => {
  return {
    name: segment.name,
    is_dynamic: true,
    filter_branch: transformGroupsToFilterBranch(segment.groups),
  };
};
