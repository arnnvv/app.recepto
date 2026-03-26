/**
 * CSV to JSON Converter Utility
 * Converts CSV files to JSON format with proper handling of headers and data types
 */

import { ICPProfile } from "@app/types";

export interface CSVToJSONOptions {
  /** Whether the first row contains headers (default: true) */
  hasHeaders?: boolean;
  /** Custom delimiter for CSV parsing (default: ',') */
  delimiter?: string;
  /** Whether to trim whitespace from values (default: true) */
  trimWhitespace?: boolean;
  /** Whether to convert string numbers to actual numbers (default: true) */
  convertNumbers?: boolean;
  /** Whether to convert string booleans to actual booleans (default: true) */
  convertBooleans?: boolean;
  /** Whether to skip empty rows (default: true) */
  skipEmptyRows?: boolean;
}

export interface CSVRow {
  [key: string]: string | number | boolean | null;
}

/**
 * Converts a CSV string to JSON array
 * @param csvString - The CSV content as a string
 * @param options - Configuration options for the conversion
 * @returns Array of objects representing the CSV data
 */
export function csvStringToJSON(csvString: string, options: CSVToJSONOptions = {}): CSVRow[] {
  const {
    hasHeaders = true,
    delimiter = ",",
    trimWhitespace = true,
    convertNumbers = true,
    convertBooleans = true,
    skipEmptyRows = true,
  } = options;

  // Split CSV into lines and filter out empty lines
  const lines = csvString.split(/\r?\n/).filter((line) => !skipEmptyRows || line.trim().length > 0);

  if (lines.length === 0) {
    return [];
  }

  // Parse headers if they exist
  let headers: string[] = [];
  let dataLines: string[] = [];

  if (hasHeaders) {
    headers = parseCSVLine(lines[0], delimiter, trimWhitespace);
    dataLines = lines.slice(1);
  } else {
    // Generate default headers if none provided
    const firstLine = parseCSVLine(lines[0], delimiter, trimWhitespace);
    headers = firstLine.map((_, index) => `column_${index + 1}`);
    dataLines = lines;
  }

  // Parse data rows
  const result: CSVRow[] = [];

  for (const line of dataLines) {
    const values = parseCSVLine(line, delimiter, trimWhitespace);

    if (values.length === 0) continue;

    const row: CSVRow = {};

    for (let i = 0; i < headers.length; i++) {
      const header = headers[i];
      const value = i < values.length ? values[i] : "";

      row[header] = convertValue(value, convertNumbers, convertBooleans);
    }

    result.push(row);
  }

  return result;
}

/**
 * Converts a CSV file to JSON array using FileReader
 * @param file - The CSV file to convert
 * @param options - Configuration options for the conversion
 * @returns Promise that resolves to array of objects representing the CSV data
 */
export function csvFileToJSON(file: File, options: CSVToJSONOptions = {}): Promise<CSVRow[]> {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No file provided"));
      return;
    }

    // Validate file type
    if (!file.name.toLowerCase().endsWith(".csv")) {
      reject(new Error("File must be a CSV file"));
      return;
    }

    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const csvString = event.target?.result as string;
        const result = csvStringToJSON(csvString, options);
        resolve(result);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => {
      reject(new Error("Failed to read file"));
    };

    reader.readAsText(file);
  });
}

/**
 * Parses a single CSV line, handling quoted values and escaping
 * @param line - Single line from CSV
 * @param delimiter - CSV delimiter
 * @param trimWhitespace - Whether to trim whitespace
 * @returns Array of parsed values
 */
function parseCSVLine(line: string, delimiter: string, trimWhitespace: boolean): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  let i = 0;

  while (i < line.length) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        // Escaped quote
        current += '"';
        i += 2;
      } else {
        // Toggle quote state
        inQuotes = !inQuotes;
        i++;
      }
    } else if (char === delimiter && !inQuotes) {
      // End of field
      result.push(trimWhitespace ? current.trim() : current);
      current = "";
      i++;
    } else {
      current += char;
      i++;
    }
  }

  // Add the last field
  result.push(trimWhitespace ? current.trim() : current);

  return result;
}

/**
 * Converts a string value to appropriate data type
 * @param value - String value to convert
 * @param convertNumbers - Whether to convert numbers
 * @param convertBooleans - Whether to convert booleans
 * @returns Converted value
 */
function convertValue(
  value: string,
  convertNumbers: boolean,
  convertBooleans: boolean
): string | number | boolean | null {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  // Convert booleans
  if (convertBooleans) {
    const lowerValue = value.toLowerCase();
    if (lowerValue === "true" || lowerValue === "false") {
      return lowerValue === "true";
    }
  }

  // Convert numbers
  if (convertNumbers) {
    const num = Number(value);
    if (!isNaN(num) && value.trim() !== "") {
      return num;
    }
  }

  return value;
}

/**
 * Downloads JSON data as a file
 * @param data - JSON data to download
 * @param filename - Name of the file to download
 */
export function downloadJSON(data: any, filename: string = "data.json"): void {
  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Example usage and helper functions
 */
export const CSVUtils = {
  /**
   * Validates if a string looks like CSV content
   * @param content - String to validate
   * @returns Whether the content appears to be CSV
   */
  isValidCSV: (content: string): boolean => {
    if (!content || typeof content !== "string") return false;

    const lines = content.split(/\r?\n/);
    if (lines.length < 2) return false;

    // Check if first line contains commas (basic CSV validation)
    const firstLine = lines[0];
    return firstLine.includes(",") || firstLine.includes(";") || firstLine.includes("\t");
  },

  /**
   * Gets the number of rows in CSV content
   * @param content - CSV content string
   * @returns Number of rows
   */
  getRowCount: (content: string): number => {
    return content.split(/\r?\n/).filter((line) => line.trim().length > 0).length;
  },

  /**
   * Gets the number of columns in CSV content
   * @param content - CSV content string
   * @param delimiter - CSV delimiter
   * @returns Number of columns
   */
  getColumnCount: (content: string, delimiter: string = ","): number => {
    const lines = content.split(/\r?\n/).filter((line) => line.trim().length > 0);
    if (lines.length === 0) return 0;

    return parseCSVLine(lines[0], delimiter, true).length;
  },
};

/**
 * LinkedIn CSV to JSON Converter
 * Specifically designed for LinkedIn connection exports with standard fields
 */

/**
 * Converts LinkedIn CSV file to JSON array
 * @param file - The LinkedIn CSV file to convert
 * @param maxRows - Maximum number of rows to parse (default: 101)
 * @returns Promise that resolves to array of LinkedIn contact objects
 */
export function linkedInCSVToJSON(file: File): Promise<ICPProfile[]> {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No file provided"));
      return;
    }

    // Validate file type
    if (!file.name.toLowerCase().endsWith(".csv")) {
      reject(new Error("File must be a CSV file"));
      return;
    }

    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const csvString = event.target?.result as string;
        const result = parseLinkedInCSV(csvString);
        resolve(result);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => {
      reject(new Error("Failed to read file"));
    };

    reader.readAsText(file);
  });
}

/**
 * Parses LinkedIn CSV string to JSON array
 * @param csvString - The LinkedIn CSV content as a string
 * @param maxRows - Maximum number of rows to parse (default: 101)
 * @returns Array of LinkedIn contact objects
 */
export function parseLinkedInCSV(csvString: string): ICPProfile[] {
  const lines = csvString.split(/\r?\n/).filter((line) => line.trim().length > 0);

  if (lines.length < 2) {
    return [];
  }

  // Expected headers for LinkedIn CSV
  const expectedHeaders = ["First Name", "Last Name", "URL", "Email Address", "Company", "Position", "Connected On"];

  // Find the actual header row by looking for the expected header pattern
  let headerRowIndex = -1;
  let headers: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const parsedHeaders = parseCSVLine(line, ",", true);

    // Check if this line contains our expected headers
    if (parsedHeaders.length >= expectedHeaders.length) {
      const isHeaderRow = expectedHeaders.every((expectedHeader) =>
        parsedHeaders.some((header) => header.trim() === expectedHeader)
      );

      if (isHeaderRow) {
        headerRowIndex = i;
        headers = parsedHeaders;
        break;
      }
    }
  }

  // If we couldn't find the header row, throw an error
  if (headerRowIndex === -1) {
    throw new Error(
      "Could not find LinkedIn CSV header row. Expected: First Name,Last Name,URL,Email Address,Company,Position,Connected On"
    );
  }

  // Create header mapping
  const headerMap: { [key: string]: number } = {};
  headers.forEach((header, index) => {
    headerMap[header.trim()] = index;
  });

  // Parse data rows (limited to maxRows) - start from the row after the header
  const contacts: ICPProfile[] = [];
  const dataLines = lines.slice(headerRowIndex + 1); // Skip header row and everything before it

  let processedRows = 0;

  for (let i = 0; i < dataLines.length; i++) {
    const line = dataLines[i];
    const values = parseCSVLine(line, ",", true);

    if (values.length === 0) continue;

    // Check if this row has a valid first name
    const firstName = values[headerMap["First Name"]] || "";
    if (!firstName.trim()) {
      // Skip rows without a first name
      continue;
    }

    const contact: ICPProfile = {
      name: firstName + " " + values[headerMap["Last Name"]] || null,
      linkedin_url: values[headerMap["URL"]],
      company: values[headerMap["Company"]] || null,
      photo_url: "",
      title: values[headerMap["Position"]] || null,
      is_active: false,
    };

    contacts.push(contact);
    processedRows++;
  }

  return contacts;
}

/**
 * Downloads LinkedIn contacts as JSON file
 * @param contacts - Array of LinkedIn contacts
 * @param filename - Name of the output file (default: 'linkedin-contacts.json')
 */
export function downloadLinkedInContacts(contacts: ICPProfile[], filename: string = "linkedin-contacts.json"): void {
  downloadJSON(contacts, filename);
}
