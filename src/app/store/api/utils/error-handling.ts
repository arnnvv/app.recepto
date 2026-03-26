import { FetchBaseQueryError } from "@reduxjs/toolkit/query";

export const errorPredicates = {
  ignoreStatus:
    (status: number | string) =>
    (error: FetchBaseQueryError): boolean => {
      if (typeof status === "number") {
        return error.status === status;
      } else if (typeof status === "string") {
        return error.status.toString() === status;
      }
      return false;
    },
  ignoreCode:
    (code: string) =>
    (error: FetchBaseQueryError): boolean => {
      if (typeof error.data === "object" && error.data !== null && "code" in error.data) {
        return (error.data as { code: string }).code === code;
      }
      return false;
    },

  errorCode:
    (code: string) =>
    (error: FetchBaseQueryError): boolean => {
      const err = error as Record<string, unknown>;
      if (typeof err.code === "string" && err.code === code) return true;
      if (typeof error.data === "object" && error.data !== null && "code" in error.data) {
        const d = error.data as { code: string };
        if (d.code === code) return true;
      }
      const errError = err.error;
      if (typeof errError === "object" && errError !== null && "code" in errError) {
        if ((errError as { code: string }).code === code) return true;
      }
      return false;
    },

  ignoreMessage:
    (message: string) =>
    (error: FetchBaseQueryError): boolean => {
      if (typeof error.data === "string") {
        return error.data.includes(message);
      }
      return false;
    },

  combineOr:
    (...predicates: Array<(error: FetchBaseQueryError) => boolean>) =>
    (error: FetchBaseQueryError): boolean => {
      return predicates.some((predicate) => predicate(error));
    },

  combineAnd:
    (...predicates: Array<(error: FetchBaseQueryError) => boolean>) =>
    (error: FetchBaseQueryError): boolean => {
      return predicates.every((predicate) => predicate(error));
    },
};

export const createManualErrorHandler = (ignoreErrorPredicate?: (error: FetchBaseQueryError) => boolean) => {
  return {
    ignoreErrorPredicate,
    showToast: false,
  };
};
