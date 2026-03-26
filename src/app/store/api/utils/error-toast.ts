import { showToast } from "@components/CustomToast";
import { AppDispatch } from "@store";
import { setError } from "@store/slices/global-error";
import { parseError } from "@utils/error";
import { TransformedFetchBaseQueryError } from "./transform-error-response";

export type ErrorPredicate = (error: TransformedFetchBaseQueryError) => boolean;
interface ShowApiErrorToast {
  transformedError: TransformedFetchBaseQueryError;
  ignoreErrorPredicate?: ErrorPredicate;
  shouldShowToast?: boolean;
  dispatch?: AppDispatch;
}
export const showApiErrorToast = ({
  transformedError,
  shouldShowToast,
  ignoreErrorPredicate,
  dispatch,
}: ShowApiErrorToast) => {
  const shouldHandleError =
    shouldShowToast && (ignoreErrorPredicate == null || !ignoreErrorPredicate(transformedError));

  if (shouldHandleError) {
    const { header, content, visible } = parseError(transformedError);
    if (visible) {
      showToast.error(content, header, { position: "top-left" });
    }

    if (dispatch) {
      dispatch(setError(transformedError));
    }
  }
};
