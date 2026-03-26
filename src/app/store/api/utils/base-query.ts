import {
  BaseQueryFn,
  FetchArgs,
  fetchBaseQuery,
  FetchBaseQueryError,
  FetchBaseQueryMeta,
  QueryReturnValue,
  retry,
  RetryOptions,
} from "@reduxjs/toolkit/query";
import type { AppDispatch, AppState } from "@store";
import { login } from "@store/slices/auth";
import { logout } from "@store/actions";
import { Mutex } from "async-mutex";
import transformApiErrorResponse from "./transform-error-response";
import { ErrorPredicate, showApiErrorToast } from "./error-toast";
import { BASE_API_URL } from "@utils/constants";
import { isFetchBaseQueryError, parseError } from "@utils/error";
import { captureException } from "@sentry/react";
import { clearAllStoredFilters } from "@store/slices/filter";
import { setDowntime } from "@store/slices/downtime";

type BackendExtraOptions = {
  authenticated?: boolean;
  ignoreErrorPredicate?: ErrorPredicate;
  showToast?: boolean;
};

type CustomBaseQueryParams = {
  baseUrl?: string;
};

type BaseQueryFetchFn = BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError,
  BackendExtraOptions,
  FetchBaseQueryMeta
>;

export type CustomBaseQueryFn = BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError,
  BackendExtraOptions & RetryOptions,
  FetchBaseQueryMeta
>;

const customFetch = (baseUrl?: string) => {
  return fetchBaseQuery({
    baseUrl: baseUrl,
    prepareHeaders: (headers, api) => {
      // Add ngrok bypass header to skip the splash page (ERR_NGROK_6024) on free tier tunnels
      headers.set("ngrok-skip-browser-warning", "true");

      const authenticated = (api.extraOptions as BackendExtraOptions)?.authenticated ?? true;

      if (authenticated === true) {
        const accessToken = (api.getState() as AppState).auth.accessToken;
        if (accessToken) {
          headers.set("Authorization", `Bearer ${accessToken}`);
        }
      }
    },
  });
};

type RefreshResponse = {
  data: {
    access_token: string;
    refresh_token: string;
  };
  message: string;
};

// Helper function to check if error indicates downtime
const isDowntimeError = (error: FetchBaseQueryError | undefined): boolean => {
  if (!error) return false;

  // Check for network errors
  if (error.status === "FETCH_ERROR" || error.status === "TIMEOUT_ERROR") {
    return true;
  }

  // Check for server error status codes (503 Service Unavailable, 502 Bad Gateway, 500 Internal Server Error)
  if (typeof error.status === "number" && (error.status === 503 || error.status === 502 || error.status === 500)) {
    return true;
  }

  return false;
};

const mutex = new Mutex();
const customBackendQuery =
  ({ baseUrl }: CustomBaseQueryParams): BaseQueryFetchFn =>
  async (args, api, extraOptions) => {
    await mutex.waitForUnlock();
    const fetch = customFetch(baseUrl);
    let response = await fetch(args, api, extraOptions);

    // Check for downtime and update state
    if (isDowntimeError(response.error)) {
      api.dispatch(setDowntime(true));
    } else if (!response.error) {
      // Clear downtime state on successful response
      api.dispatch(setDowntime(false));
    }

    if (response.error && response.error.status === 401) {
      // Handle 401 Unauthorized error
      if (!mutex.isLocked()) {
        const release = await mutex.acquire();
        try {
          const { data } = await fetch(
            {
              url: "/v1/auth/refresh",
              method: "POST",
              body: {
                refresh_token: (api.getState() as AppState).auth.refreshToken,
              },
            },
            api,
            extraOptions
          );
          if (data) {
            const { access_token, refresh_token } = (data as RefreshResponse).data;
            api.dispatch(login({ accessToken: access_token, refreshToken: refresh_token }));
            response = await fetch(args, api, extraOptions);
            // Check for downtime after retry
            if (isDowntimeError(response.error)) {
              api.dispatch(setDowntime(true));
            } else if (!response.error) {
              api.dispatch(setDowntime(false));
            }
          } else {
            api.dispatch(clearAllStoredFilters());
            api.dispatch(logout());
          }
        } finally {
          release();
        }
      } else {
        // If mutex is locked by some other failed request, wait for it to unlock and then retry
        await mutex.waitForUnlock();
        response = await fetch(args, api, extraOptions);
        // Check for downtime after retry
        if (isDowntimeError(response.error)) {
          api.dispatch(setDowntime(true));
        } else if (!response.error) {
          api.dispatch(setDowntime(false));
        }
      }
    } else if (response.error && response.error.status !== 401) {
      const transformedError = transformApiErrorResponse(response.error);
      const parsedError = parseError(transformedError);
      captureException(`Error in endpoint: ${api.endpoint}`, {
        tags: {
          api: "RTK Query Api Error",
          endpoint: api.endpoint,
          status: response.error.status,
        },
        extra: {
          args,
          type: api.type,
          data: response.error.data,
          message: parsedError.content,
        },
      });

      if (api.type === "mutation" || typeof response.error.status !== "number" || response.error.status <= 500) {
        showApiErrorToast({
          transformedError,
          dispatch: api.dispatch as AppDispatch,
          shouldShowToast: (extraOptions as BackendExtraOptions)?.showToast ?? true,
          ignoreErrorPredicate: (extraOptions as BackendExtraOptions)?.ignoreErrorPredicate,
        });
      }

      return {
        error: transformedError,
        data: undefined,
        meta: response.meta,
      } as QueryReturnValue<unknown, FetchBaseQueryError, FetchBaseQueryMeta>;
    }
    return response;
  };

export const customBackendQueryWithRetry: CustomBaseQueryFn = retry(
  customBackendQuery({
    baseUrl: BASE_API_URL,
  }),
  {
    retryCondition: (error, _args, { attempt, baseQueryApi, extraOptions }) => {
      if (baseQueryApi.type === "mutation" || attempt >= 3) {
        if (
          attempt >= 3 &&
          baseQueryApi.type !== "mutation" &&
          isFetchBaseQueryError(error) &&
          typeof error.status === "number" &&
          error.status >= 500
        ) {
          const transformedError = transformApiErrorResponse(error);
          showApiErrorToast({
            transformedError,
            dispatch: baseQueryApi.dispatch as any,
            shouldShowToast: (extraOptions as BackendExtraOptions)?.showToast ?? true,
            ignoreErrorPredicate: (extraOptions as BackendExtraOptions)?.ignoreErrorPredicate,
          });
        }
        return false;
      }
      if (isFetchBaseQueryError(error) && (error.status === "FETCH_ERROR" || error.status === "TIMEOUT_ERROR")) {
        return true;
      }

      return false;
    },
  }
);

export default customBackendQuery;
