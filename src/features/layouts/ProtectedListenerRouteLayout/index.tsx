import { useEffect, useMemo } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useFetchUserQuery, useGetCompanyPlaysQuery } from "@services/api";
import SSEChannelsListener from "@services/sse";
import { useAppSelector } from "@store";
import { isAuthenticated } from "@store/slices/auth";
import { BASE_API_URL, LOGIN_ROUTE, QualifiedLeadViewEnum } from "@utils/constants";
import useScreenSize from "@hooks/screen-size";
import { SSEProvider } from "@services/sse/tools";
import Styles from "./index.module.scss";
import { identify } from "@services/analytics/mixpanel";
import SlackPlatformConnectionProvider from "@context/SlackPlatformConnection";
import LottieLoader from "@components/LottieLoader";
import { useAppDispatch } from "@store";
import { setQualifiedLeadViewFilter } from "@store/slices/filter";
import { selectActiveCompany } from "@store/slices/superadmin";

const ProtectedListenerRouteLayout: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const isUserAuthenticated = useAppSelector(isAuthenticated);

  const location = useLocation();
  const { isMobile } = useScreenSize();

  // automatically fetch user if authenticated and makes it unauthenticated if the user is not found or an error occurs
  const {
    data: user,
    isError: isUserError,
    isSuccess: userSuccess,
  } = useFetchUserQuery(undefined, {
    skip: !isUserAuthenticated,
  });
  const activeCompany = useAppSelector(selectActiveCompany);

  const companyId = useMemo(() => {
    if (activeCompany) {
      return activeCompany.id;
    }
    return user?.company?.id;
  }, [activeCompany, user?.company?.id]);

  const {
    data: companyPlays,
    isSuccess: isCompanyPlaysSuccess,
    isError: isCompanyPlaysError,
  } = useGetCompanyPlaysQuery({ companyId: companyId! || "", active: true }, { skip: !companyId });

  const automatedPlayInstances = useMemo(() => {
    return (
      companyPlays?.flatMap(
        (play) =>
          play.instances?.filter((instance) => instance.is_active && instance.qualifications_enabled === true) ?? []
      ) ?? []
    );
  }, [companyPlays]);

  const manualPlayInstances = useMemo(() => {
    return (
      companyPlays?.flatMap(
        (play) =>
          play.instances?.filter((instance) => instance.is_active && instance.qualifications_enabled === false) ?? []
      ) ?? []
    );
  }, [companyPlays]);

  useEffect(() => {
    if (automatedPlayInstances.length === 0 && manualPlayInstances.length > 0) {
      dispatch(setQualifiedLeadViewFilter(QualifiedLeadViewEnum.MANUAL));
    } else if (automatedPlayInstances.length > 0) {
      dispatch(setQualifiedLeadViewFilter(QualifiedLeadViewEnum.SCOUT));
    }
  }, [automatedPlayInstances, manualPlayInstances, dispatch]);

  useEffect(() => {
    if (userSuccess) {
      identify(user?.id);
    }
  }, [userSuccess]);

  useEffect(() => {
    if (!isUserAuthenticated) {
      localStorage.setItem("redirectUrl", location.pathname + location.search);
      navigate(LOGIN_ROUTE, {
        replace: true,
      });
    } else {
      localStorage.removeItem("redirectUrl");
    }
  }, [isUserAuthenticated]);

  const onboardingStatus = user?.company?.onboarding_status;

  return isMobile && !location.pathname.startsWith("/dashboard/lead") ? (
    <div className={Styles.mobileBanner}>Please view on a desktop device</div>
  ) : (
    <>
      {userSuccess && onboardingStatus === "play_activation_pending" ? (
        location.pathname === "/dashboard/plays" ? (
          <SSEProvider endpoint={`${BASE_API_URL}/v1/events`}>
            <SSEChannelsListener>
              <SlackPlatformConnectionProvider>
                <Outlet />
              </SlackPlatformConnectionProvider>
            </SSEChannelsListener>
          </SSEProvider>
        ) : (
          <Navigate to="/dashboard/plays" replace />
        )
      ) : userSuccess && isCompanyPlaysSuccess ? (
        <SSEProvider endpoint={`${BASE_API_URL}/v1/events`}>
          <SSEChannelsListener>
            <SlackPlatformConnectionProvider>
              <Outlet />
            </SlackPlatformConnectionProvider>
          </SSEChannelsListener>
        </SSEProvider>
      ) : isUserError || isCompanyPlaysError ? (
        <Navigate to="/login" replace /> // Anyerror happens, redirect to login page ( shouldn't hit because already handle by useEffect )
      ) : (
        <LottieLoader />
      )}
    </>
  );
};

export default ProtectedListenerRouteLayout;
