/**
 * Serializes an object to a plain JavaScript object/dictionary
 * Similar to Python's serialize_to_dict function
 *
 * @param obj - The object to serialize
 * @returns A serialized version of the object
 */
export const serializeToDict = (obj: any): any => {
  if (
    typeof obj === "string" ||
    typeof obj === "number" ||
    typeof obj === "boolean" ||
    obj === null ||
    obj === undefined
  ) {
    return obj;
  }

  if (obj instanceof Date) {
    return obj.toISOString();
  }
  if (obj instanceof Error) {
    return `Error: ${obj.message}, Name: ${obj.name}`;
  }

  if (Array.isArray(obj) || obj instanceof Set) {
    const arrayToProcess = Array.isArray(obj) ? obj : Array.from(obj);
    return arrayToProcess.map((item) => serializeToDict(item));
  }

  if (obj instanceof Map) {
    const mapObj: Record<string, any> = {};
    for (const [key, value] of obj.entries()) {
      mapObj[String(key)] = serializeToDict(value);
    }
    return mapObj;
  }

  if (typeof obj === "object") {
    const result: Record<string, any> = {};

    // Get all enumerable properties (including inherited ones)
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        try {
          result[key] = serializeToDict(obj[key]);
        } catch (error) {
          // If serialization fails for a property, store error info
          result[key] = `Serialization error: ${error instanceof Error ? error.message : "Unknown error"}`;
        }
      }
    }

    // If no enumerable properties found, try to get constructor name
    if (Object.keys(result).length === 0 && obj.constructor && obj.constructor.name !== "Object") {
      return {
        constructorName: obj.constructor.name,
        info: "Object had no enumerable properties",
      };
    }

    return result;
  }

  if (typeof obj === "function") {
    return `Unserializable type: function (${obj.name || "anonymous"})`;
  }

  return `Unserializable type: ${typeof obj}`;
};

/**
 * Safely serializes an object to JSON string
 *
 * @param obj - The object to serialize
 * @param space - Number of spaces for indentation (optional)
 * @returns JSON string representation
 */
export const safeJsonStringify = (obj: any, space?: number): string => {
  try {
    const serialized = serializeToDict(obj);
    return JSON.stringify(serialized, null, space);
  } catch (error) {
    return JSON.stringify(
      {
        error: "Failed to serialize object",
        message: error instanceof Error ? error.message : "Unknown error",
        type: typeof obj,
      },
      null,
      space
    );
  }
};
