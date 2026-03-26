export const deepClone = <T>(value: T): T => {
  // Base case: if value is not an object, return it as is
  if (!value || typeof value !== "object") {
    return value;
  }

  // If it's an array, map over it and deep clone each item
  if (Array.isArray(value)) {
    return value.map((item) => deepClone(item)) as T;
  }

  // If it's an object, iterate over its keys and deep clone each value
  return Object.keys(value).reduce(
    (acc: Record<string, any>, key) => {
      acc[key] = deepClone((value as Record<string, any>)[key]);
      return acc;
    },
    {} as Record<string, any>
  ) as T;
};
