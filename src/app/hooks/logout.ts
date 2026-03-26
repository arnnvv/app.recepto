import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { useSignOutUserAmplifyMutation } from "@services/api";
import { logout } from "@store/actions";
import { LOGIN_ROUTE } from "@utils/constants";
import { useNavigate } from "react-router-dom";
import { track } from "@services/analytics/mixpanel";
import { AuthEvent } from "@utils/constants/mixpanel-events";
import mixpanel from "mixpanel-browser";
import { clearAllStoredFilters } from "@store/slices/filter";

interface UseLogoutOptions {
  redirectUrl?: string;
  onLogoutStart?: () => void;
  onLogoutSuccess?: () => void;
  onLogoutError?: (error: unknown) => void;
}

export const useLogout = ({
  redirectUrl = LOGIN_ROUTE,
  onLogoutStart,
  onLogoutSuccess,
  onLogoutError,
}: UseLogoutOptions = {}) => {
  const dispatch = useDispatch();
  const [signOutUserAmplify] = useSignOutUserAmplifyMutation();
  const navigate = useNavigate();

  const handleLogout = useCallback(async () => {
    try {
      onLogoutStart?.();

      await signOutUserAmplify().unwrap();

      track(AuthEvent.SignOut);
      mixpanel.reset();
      dispatch(clearAllStoredFilters());
      dispatch(logout());

      onLogoutSuccess?.();

      if (redirectUrl.startsWith("http")) {
        window.location.href = redirectUrl;
      } else {
        navigate(redirectUrl, { replace: true });
      }
    } catch (error) {
      onLogoutError?.(error);
      console.error("Logout failed:", JSON.stringify(error));
    }
  }, [dispatch, signOutUserAmplify, redirectUrl, onLogoutStart, onLogoutSuccess, onLogoutError]);

  return {
    logout: handleLogout,
  };
};
