import CheckmarkIcon from "@assets/icons/checkmark.svg";
import CircleIcon from "@assets/icons/circle.svg";
import GoogleIcon from "@assets/icons/google.svg";
import EmailIcon from "@assets/icons/new/mail-basic.svg";
import ReceptoCompleteIcon from "@assets/icons/new/recepto-complete.svg";
import GoogleSignInGis from "@components/GoogleSignInGis";
import { showToast } from "@components/CustomToast";
import { AuthenticationLayoutOutletContext } from "@features/layouts/AuthenticationLayout";
import {
  useGoogleSignInAmplifyMutation,
  useGoogleSignInWithCredentialAmplifyMutation,
  useSignInByEmailAmplifyMutation,
} from "@services/api";
import { PLACEHOLDER_EMAIL } from "@utils/constants";
import { SignInMethod } from "@utils/constants/enums";
import { IsEmailValid } from "@utils/validators/email";
import { Calendar, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import Styles from "./index.module.scss";

const LoginPage = () => {
  const [searchParams] = useSearchParams();
  const domainParam = searchParams.get("domain");
  const domain = domainParam && IsEmailValid(domainParam) ? domainParam : null;

  const [signInByEmailAmplify] = useSignInByEmailAmplifyMutation();

  const [googleSignIn] = useGoogleSignInAmplifyMutation();
  const [googleSignInWithCredential] = useGoogleSignInWithCredentialAmplifyMutation();

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
  const useGisButton = Boolean(googleClientId);

  const { handleShowOtpScreen, handleLoginUser } = useOutletContext<AuthenticationLayoutOutletContext>();

  // const [passwordHidden, setPasswordHidden] = useState(true);
  const [isEmailValid, setIsEmailValid] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Refs to track ongoing requests for cancellation
  const currentEmailSignInRef = useRef<{ abort: () => void } | null>(null);
  const currentGoogleSignInRef = useRef<{ abort: () => void } | null>(null);

  // Cleanup effect to cancel pending requests on unmount
  useEffect(() => {
    return () => {
      if (currentEmailSignInRef.current) {
        currentEmailSignInRef.current.abort();
      }
      if (currentGoogleSignInRef.current) {
        currentGoogleSignInRef.current.abort();
      }
    };
  }, []);

  // const handlePasswordHide = () => {
  //   setPasswordHidden(!passwordHidden);
  // };

  const handleEmailValidation = (e: React.ChangeEvent<HTMLInputElement>) => {
    const email = (e.target as HTMLInputElement).value;
    setIsEmailValid(IsEmailValid(email));
  };

  const handleEmailSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isLoading) return;

    setIsLoading(true);
    try {
      const email = (e.target as HTMLFormElement).email.value;
      const signInRequest = signInByEmailAmplify({ email });
      currentEmailSignInRef.current = signInRequest;
      const signInResponse = await signInRequest;
      if (signInResponse.data) {
        if (signInResponse.data.nextStep.signInStep === "DONE") {
          handleLoginUser(SignInMethod.EMAIL_PASSWORD);
        } else if (signInResponse.data.nextStep.signInStep === "CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE") {
          showToast.info("Please check your email for the OTP code to log in.", "Verification Code Sent", {
            position: "top-left",
          });
          handleShowOtpScreen(email);
        }
      }
    } catch (error) {
      // Handle aborted requests gracefully
      if (error instanceof Error && error.name !== "AbortError") {
        // Handle other errors as needed
        console.error("Sign in error:", error);
      }
    } finally {
      currentEmailSignInRef.current = null;
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isLoading) return;

    setIsLoading(true);
    try {
      const googleSignInRequest = googleSignIn(domain ? { loginHint: domain } : undefined);
      currentGoogleSignInRef.current = googleSignInRequest;
      await googleSignInRequest;
    } catch (error) {
      // Handle aborted requests gracefully
      if (error instanceof Error && error.name !== "AbortError") {
        // Handle other errors as needed
        console.error("Google sign in error:", error);
      }
    } finally {
      currentGoogleSignInRef.current = null;
      setIsLoading(false);
    }
  };

  const handleGoogleCredential = async (credential: string) => {
    if (isLoading) return;

    setIsLoading(true);
    try {
      const result = await googleSignInWithCredential(credential);
      if (!result.error) {
        handleLoginUser(SignInMethod.GOOGLE);
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        console.error("Google sign in error:", error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailOptionClick = () => {
    if (isLoading) return;
    setShowEmailForm(true);
  };

  const handleBackToOptions = () => {
    if (isLoading) {
      // Cancel any ongoing authentication requests
      if (currentEmailSignInRef.current) {
        currentEmailSignInRef.current.abort();
        currentEmailSignInRef.current = null;
      }
      if (currentGoogleSignInRef.current) {
        currentGoogleSignInRef.current.abort();
        currentGoogleSignInRef.current = null;
      }
      setIsLoading(false);
    }
    setShowEmailForm(false);
  };

  return (
    <div className={Styles.loginPage}>
      <div className={Styles.loginPageContainer}>
        <img src={ReceptoCompleteIcon} alt="Recepto" className={Styles.loginPageContainerReceptoIcon} />

        {!showEmailForm ? (
          <div className={Styles.loginPageOptionsView}>
            <span className={Styles.loginPageHeaderTitle}>Log in to your Account</span>
            <p className={Styles.loginPageHeaderP}>
              {domain ? (
                <>
                  Please log in using the specified email:{" "}
                  <span className={Styles.loginPageHeaderEmailHighlight}>{domain}</span>
                </>
              ) : (
                "Welcome back! Select a method to log in:"
              )}
            </p>

            <div className={Styles.loginPageLoginOptions}>
              {useGisButton && googleClientId ? (
                <GoogleSignInGis
                  clientId={googleClientId}
                  onCredential={handleGoogleCredential}
                  loginHint={domain ?? undefined}
                  disabled={isLoading}
                />
              ) : (
                <div
                  className={[
                    Styles.loginPageGoogle,
                    domain ? Styles.loginPageGooglePersonalized : "",
                    isLoading ? Styles.disabled : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={handleGoogleSignIn}
                  style={{
                    opacity: isLoading ? 0.6 : 1,
                    cursor: isLoading ? "not-allowed" : "pointer",
                  }}
                >
                  {domain ? (
                    <>
                      <img
                        className={Styles.loginPageGoogleAvatar}
                        src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                          domain.split("@")[0]
                        )}&background=4285F4&color=fff&size=32`}
                        alt=""
                      />
                      <div className={Styles.loginPageGoogleTextBlock}>
                        <span className={Styles.loginPageGoogleTextPrimary}>
                          {isLoading
                            ? "Signing in..."
                            : `Sign in as ${domain
                                .split("@")[0]
                                .split(".")[0]
                                .replace(/^./, (c) => c.toUpperCase())}`}
                        </span>
                        {!isLoading && (
                          <span className={Styles.loginPageGoogleTextSecondary}>
                            {domain}
                            <ChevronDown className={Styles.loginPageGoogleChevron} size={14} />
                          </span>
                        )}
                      </div>
                      <img className={Styles.loginPageGoogleImage} src={GoogleIcon} alt="google" />
                    </>
                  ) : (
                    <>
                      <img className={Styles.loginPageGoogleImage} src={GoogleIcon} alt="google" />
                      <div className={Styles.loginPageGoogleText}>
                        {isLoading ? "Signing in..." : "Continue with Google"}
                      </div>
                    </>
                  )}
                </div>
              )}

              <div
                className={[Styles.loginPageEmailOption, isLoading ? Styles.disabled : ""].join(" ")}
                onClick={handleEmailOptionClick}
                style={{
                  opacity: isLoading ? 0.6 : 1,
                  cursor: isLoading ? "not-allowed" : "pointer",
                }}
              >
                <img className={Styles.loginPageEmailImage} src={EmailIcon} alt="email" />
                <div className={Styles.loginPageEmailText}>Continue with Email</div>
              </div>
            </div>
            <div className={Styles.loginPageLoginOptions}>
              <div className={Styles.loginPageCreateAccount}>
                {domain ? "Want expert guidance?" : "Don't have an account?"}
              </div>

              <Link className={Styles.bookACall} to={"https://recepto.ai/#book-a-demo"} target="_blank">
                <Calendar className={Styles.bookACallIcon} size={16} />
                <div className={Styles.bookACallText}>Book a setup call</div>
              </Link>
            </div>
          </div>
        ) : (
          <div className={Styles.loginPageEmailView}>
            <button className={Styles.loginPageBackButton} onClick={handleBackToOptions} style={{ cursor: "pointer" }}>
              {isLoading ? "← Cancel" : "← Back"}
            </button>
            <span className={Styles.loginPageHeaderTitle}>Log in with Email</span>
            <p className={Styles.loginPageHeaderP}>Welcome back! Please enter your details</p>

            <form
              className={Styles.loginPageEmail}
              onSubmit={handleEmailSignIn}
              autoComplete="off"
              aria-autocomplete="none"
            >
              <div className={Styles.loginPageEmailField}>
                <span>Work email address</span>
                <div className={Styles.loginPageEmailFieldEmail}>
                  <input
                    onChange={handleEmailValidation}
                    defaultValue={domain || ""}
                    required
                    name="email"
                    className={Styles.loginPageEmailFieldInput}
                    type="email"
                    autoFocus={!!domain}
                    placeholder={PLACEHOLDER_EMAIL}
                  />
                  {isEmailValid ? <img src={CheckmarkIcon} alt="valid" /> : <img src={CircleIcon} alt="invalid" />}
                </div>
              </div>
              <div className={Styles.loginPageEmailFooter}>
                <div className={Styles.loginPageEmailRemember}>
                  <input type="checkbox" name="remember-me" value="remember-me" />
                  <span>Remember Me</span>
                </div>
              </div>
              <button
                type="submit"
                className={Styles.loginPageEmailSignin}
                disabled={isLoading}
                style={{
                  opacity: isLoading ? 0.6 : 1,
                  cursor: isLoading ? "not-allowed" : "pointer",
                }}
              >
                {isLoading ? "Signing in..." : "Log in"}
              </button>
            </form>

            <div className={Styles.loginPageLoginOptions}>
              <div className={Styles.loginPageCreateAccount}>
                {domain ? "Want expert guidance?" : "Don't have an account?"}
              </div>

              <Link className={Styles.bookACall} to={"https://recepto.ai/#book-a-demo"} target="_blank">
                <Calendar className={Styles.bookACallIcon} size={16} />
                <div className={Styles.bookACallText}>Book a setup call</div>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
