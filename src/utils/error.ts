import { ApiResponsePayload } from "@app/types";

/** Extracts a human-readable error message from an unknown error (axios-style or Error). */
export const getErrorMessage = (err: unknown): string | undefined => {
  if (err instanceof Error) return err.message;
  if (typeof err !== "object" || err === null) return undefined;
  const o = err as Record<string, unknown>;
  const data = o.data;
  if (data && typeof data === "object" && data !== null) {
    const d = data as Record<string, unknown>;
    if (typeof d.message === "string") return d.message;
    if (typeof d.detail === "string") return d.detail;
    if (typeof d.error === "string") return d.error;
  }
  if (typeof o.message === "string") return o.message;
  return undefined;
};

/** Type guard for error objects with optional status (e.g. axios/RTK Query). */
export const hasStatus = (err: unknown): err is { status?: number; data?: unknown } =>
  typeof err === "object" && err !== null && "status" in err;
import { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { TransformedFetchBaseQueryError } from "@store/api/utils/transform-error-response";
import { Prettify } from "@utils/type/type-utils";

type ErrorResult = {
  header: string;
  content: string;
  visible: boolean;
};

export type RawApiError = Prettify<Extract<FetchBaseQueryError, { status: number }>>;

export type ApiError = Prettify<
  RawApiError & {
    data: ApiResponsePayload;
  }
>;

type TransformedApiError = Prettify<Extract<TransformedFetchBaseQueryError, { status: number }>>;

export const isApiResponsePayload = (data: unknown): data is ApiResponsePayload => {
  return (
    typeof data === "object" &&
    data !== null &&
    "message" in (data as ApiResponsePayload) &&
    typeof (data as ApiResponsePayload).message === "string"
  );
};

export const isFetchBaseQueryError = (error: unknown): error is FetchBaseQueryError =>
  "status" in (error as FetchBaseQueryError);

export const isRawApiError = (error: FetchBaseQueryError): error is RawApiError => typeof error.status === "number";

export const isApiError = (error: FetchBaseQueryError): error is ApiError =>
  isRawApiError(error) && isApiResponsePayload(error.data);

export const isTransformedApiError = (error: TransformedFetchBaseQueryError): error is TransformedApiError =>
  typeof error.status === "number" && typeof error.data === "string";

const handleApiError = (error: TransformedApiError): ErrorResult => {
  switch (error.status) {
    case 400:
      return {
        header: "Bad Request",
        content: error.data,
        visible: true,
      };
    case 401:
      return {
        header: "Unauthorized",
        content: error.data,
        visible: true,
      };
    case 402:
      return {
        header: "Payment Required",
        content: error.data,
        visible: true,
      };
    case 403:
      return {
        header: "Forbidden",
        content: error.data,
        visible: true,
      };
    case 404:
      return {
        header: "Not Found",
        content: error.data,
        visible: false,
      };
    case 500:
      return {
        header: "Internal Server Error",
        content: error.data,
        visible: false,
      };
    default:
      return {
        header: "Unexpected Error",
        content: error.data,
        visible: false,
      };
  }
};

export const parseError = (error: TransformedFetchBaseQueryError): ErrorResult => {
  if (isTransformedApiError(error)) {
    return handleApiError(error);
  } else {
    switch (error.status) {
      case "CUSTOM_ERROR":
        return {
          header: "Unexpected Error",
          content: error.error,
          visible: false,
        };
      case "FETCH_ERROR":
        return {
          header: "Fetching Error",
          content: error.error,
          visible: false,
        };
      case "PARSING_ERROR":
        return {
          header: "Parsing Error",
          content: error.error,
          visible: false,
        };
      case "TIMEOUT_ERROR":
        return {
          header: "Timeout Error",
          content: error.error,
          visible: true,
        };
      default:
        return {
          header: "Unexpected Error",
          content: "An unexpected error occurred",
          visible: false,
        };
    }
  }
};
