import { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { isApiResponsePayload, isRawApiError } from "@utils/error";
import { Prettify } from "../../../../utils/type/type-utils";

type RawTransformedFetchBaseQueryError<T extends FetchBaseQueryError = FetchBaseQueryError> = T extends {
  status: number;
}
  ? Omit<T, "data"> & { data: string }
  : T;

export type TransformedFetchBaseQueryError = Prettify<RawTransformedFetchBaseQueryError>;
const transformApiErrorResponse = (error: FetchBaseQueryError): TransformedFetchBaseQueryError => {
  let transformedError: TransformedFetchBaseQueryError;

  if (isRawApiError(error)) {
    if (isApiResponsePayload(error.data) && error.data.message) {
      transformedError = {
        ...error,
        data: error.data.message,
      };
    } else if (typeof error.data === "string") {
      transformedError = {
        ...error,
        data: error.data,
      };
    } else {
      transformedError = {
        ...error,
        data: "An unexpected error occurred.",
      };
    }
  } else {
    transformedError = error;
  }

  return transformedError as TransformedFetchBaseQueryError;
};

export default transformApiErrorResponse;
