import { showToast } from "@components/CustomToast";
import { FetchBaseQueryError } from "@reduxjs/toolkit/query/react";
import { useAppDispatch } from "@store";
import transformApiErrorResponse from "@store/api/utils/transform-error-response";
import { setError } from "@store/slices/global-error";
import { parseError } from "@utils/error";
import { useEffect } from "react";

export type ErrorPredicate = (error: FetchBaseQueryError) => boolean;

export type UseErrorModalProps = {
  error?: FetchBaseQueryError;
  ignoreErrorPredicate?: ErrorPredicate;
  isError?: boolean;
};

/**
 * @deprecated This hook is deprecated. Error handling is now centralized in the base query. (Obviously this comment is AI generated but can be helpful in future)
 *
 * MIGRATION GUIDE:
 *
 * OLD WAY:
 * ```tsx
 * const [myMutation, { error, isError }] = useMyMutationMutation();
 * useErrorModal({ error, isError });
 * ```
 *
 * NEW WAY:
 * ```tsx
 * const [myMutation, { error, isError }] = useMyMutationMutation();
 * // That's it! Errors are handled automatically.
 * ```
 *
 * For custom error handling, use extraOptions in your endpoint:
 * ```tsx
 * myEndpoint: builder.mutation({
 *   query: (data) => ({
 *     url: "/endpoint",
 *     method: "POST",
 *     body: data,
 *     extraOptions: {
 *       ignoreErrorPredicate: (error) => error.status === 404,
 *       showToast: false // to disable automatic toast
 *     }
 *   })
 * })
 * ```
 */
const useErrorModal = (props: UseErrorModalProps) => {
  const { error, ignoreErrorPredicate, isError } = props;
  const dispatch = useAppDispatch();

  useEffect(() => {
    const shouldShowErrorModal =
      error != null && (ignoreErrorPredicate == null || !ignoreErrorPredicate(error)) && isError === true;

    if (shouldShowErrorModal) {
      const { header, content, visible } = parseError(transformApiErrorResponse(error));
      visible && showToast.error(content, header, { position: "top-left" });
      dispatch(setError(error));
    }
  }, [error, ignoreErrorPredicate, isError, dispatch]);
};

export default useErrorModal;
