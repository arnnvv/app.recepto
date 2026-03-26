import { createApi, fetchBaseQuery, FetchBaseQueryError, retry } from "@reduxjs/toolkit/query/react";
import { CMS_API_ACCESS_TOKEN, CMS_API_URL } from "@utils/constants";

const baseFetchQuery = fetchBaseQuery({
  baseUrl: CMS_API_URL,
  headers: {
    Authorization: `Bearer ${CMS_API_ACCESS_TOKEN}`,
  },
});

const isFetchBaseQueryError = (err: unknown): err is FetchBaseQueryError => {
  return typeof err === "object" && err !== null && "status" in err;
};

const customCmsQueryWithRetry = retry(baseFetchQuery, {
  retryCondition: (error: unknown, _args: unknown, extraArgs: { attempt: number }) => {
    const { attempt } = extraArgs;
    if (attempt >= 3) {
      return false;
    }

    if (isFetchBaseQueryError(error)) {
      if (
        error.status === "FETCH_ERROR" ||
        error.status === "TIMEOUT_ERROR" ||
        error.status === "PARSING_ERROR" ||
        (typeof error.status === "number" && error.status >= 400)
      ) {
        return true;
      }
    }

    return false;
  },
});

const cmsApi = createApi({
  reducerPath: "cms",
  baseQuery: customCmsQueryWithRetry,
  endpoints: () => ({}),
});

export default cmsApi;
