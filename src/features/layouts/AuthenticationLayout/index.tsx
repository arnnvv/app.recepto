import EmailOTP from "@features/layouts/AuthenticationLayout/components/EmailOTP";
import { useFetchUserQuery, useLoginUserV2Mutation } from "@services/api";
import { useAppSelector } from "@store";
import { isAuthenticated } from "@store/slices/auth";
import { SignInMethod } from "@utils/constants/enums";
import { AuthEvent } from "@utils/constants/mixpanel-events";
import { Hub } from "aws-amplify/utils";
import { identify, track } from "@services/analytics/mixpanel";
import { useEffect, useState } from "react";
import { Navigate, Outlet, useNavigate } from "react-router-dom";
import LoginBackground from "@assets/images/login-background-new.png";
import Styles from "./index.module.scss";
import LottieLoader from "@components/LottieLoader";

export type AuthenticationLayoutOutletContext = {
  handleShowOtpScreen: (email: string) => void;
  handleLoginUser: (method: SignInMethod) => void;
};

const AuthenticationLayout: React.FC = () => {
  const [showOtpScreen, setShowOtpScreen] = useState(false);
  const isUserAuthenticated = useAppSelector(isAuthenticated);
  const redirectUrl = localStorage.getItem("redirectUrl");
  const [email, setEmail] = useState("");
  const navigate = useNavigate();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isInitialLoginAttemptComplete, setIsInitialLoginAttemptComplete] = useState(false);

  const [loginUser, { isUninitialized: isLoginUserUninitialized }] = useLoginUserV2Mutation();

  const { data: user } = useFetchUserQuery(undefined, { skip: !isUserAuthenticated });

  const handleLoginUser = async (method: SignInMethod) => {
    setIsLoggingIn(true);
    const loginResponse = await loginUser();
    if (loginResponse.data && !loginResponse.error) {
      const user = loginResponse.data;
      identify(user.id);
      track(AuthEvent.SignIn, {
        method: method,
        userId: user.id,
      });

      const onboardingStatus = user?.company?.onboarding_status;
      if (onboardingStatus === "play_activation_pending") {
        navigate(redirectUrl || "/dashboard/plays");
      } else {
        navigate(redirectUrl || "/dashboard");
      }
    } else if (loginResponse.error) {
      // Error is now handled centrally by the queryFn wrapper
    }

    setIsLoggingIn(false);
    setIsInitialLoginAttemptComplete(true);
  };

  useEffect(() => {
    const unsubscribe = Hub.listen("auth", ({ payload }) => {
      switch (payload.event) {
        case "signInWithRedirect":
          handleLoginUser(SignInMethod.GOOGLE);
          break;
        case "signInWithRedirect_failure":
          // Google sign in failure is now handled centrally
          break;
      }
    });

    handleLoginUser(SignInMethod.SESSION);

    return unsubscribe;
  }, []);

  const handleShowOtpScreen = (email: string) => {
    setEmail(email);
    setShowOtpScreen(true);
  };

  if (isUserAuthenticated) {
    if (user) {
      const onboardingStatus = user?.company?.onboarding_status;
      if (onboardingStatus === "play_activation_pending") {
        return <Navigate to="/dashboard/plays" />;
      } else {
        return <Navigate to="/dashboard" />;
      }
    }
  }

  if ((isLoggingIn || !isInitialLoginAttemptComplete) && !isLoginUserUninitialized) {
    return <LottieLoader />;
  }

  return (
    <div className={Styles.authenticationLayout}>
      <div className={Styles.authenticationLayoutLeft}>
        {showOtpScreen ? (
          <EmailOTP
            email={email}
            onCanceled={() => {
              setShowOtpScreen(false);
            }}
            handleLoginUser={handleLoginUser}
          />
        ) : (
          <Outlet
            context={{
              handleShowOtpScreen,
              handleLoginUser,
            }}
          />
        )}
      </div>
      <img src={LoginBackground} loading="lazy" className={Styles.authenticationLayoutRight} />
    </div>
  );
};

export default AuthenticationLayout;
