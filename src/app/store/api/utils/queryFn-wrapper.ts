import { CustomBaseQueryFn } from "./base-query";
import { ErrorPredicate, showApiErrorToast } from "./error-toast";
import {
  BaseQueryApi,
  BaseQueryError,
  BaseQueryExtraOptions,
  BaseQueryMeta,
  QueryReturnValue,
} from "@reduxjs/toolkit/query";
import transformApiErrorResponse from "./transform-error-response";
import { captureException } from "@sentry/react";
export interface QueryFnExtraOptions {
  ignoreErrorPredicate?: ErrorPredicate;
  showToast?: boolean;
}

export const withQueryFnErrorHandling = <QueryArg, BaseQuery extends CustomBaseQueryFn, ResultType>(
  originalQueryFn: (
    arg: QueryArg,
    api: BaseQueryApi,
    extraOptions: BaseQueryExtraOptions<BaseQuery>,
    baseQuery: (arg: Parameters<BaseQuery>[0]) => ReturnType<BaseQuery>
  ) => Promise<QueryReturnValue<Exclude<ResultType, undefined>, BaseQueryError<BaseQuery>, BaseQueryMeta<BaseQuery>>>
) => {
  return async (
    arg: QueryArg,
    api: BaseQueryApi,
    extraOptions: BaseQueryExtraOptions<BaseQuery>,
    baseQuery: (arg: Parameters<BaseQuery>[0]) => ReturnType<BaseQuery>
  ) => {
    const result = await originalQueryFn(arg, api, extraOptions, baseQuery);
    if (result.error) {
      captureException(`Error in endpoint: ${api.endpoint}`, {
        tags: {
          api: "RTK Query Api Error",
          endpoint: api.endpoint,
          status: result.error.status,
        },
        extra: {
          arg,
          type: api.type,
          data: result.error.data,
        },
      });
      showApiErrorToast({
        transformedError: transformApiErrorResponse(result.error),
        ignoreErrorPredicate: extraOptions?.ignoreErrorPredicate,
        shouldShowToast: extraOptions?.showToast ?? true,
        dispatch: api.dispatch,
      });
    }

    return result;
  };
};
