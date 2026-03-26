import { useRef, useState, useEffect } from "react";
import ReceptoCompleteIcon from "@assets/icons/new/recepto-complete.svg";
import GoogleIcon from "@assets/icons/google.svg";
import Styles from "./index.module.scss";
import {
  useConfirmSignInMutation,
  useGoogleSignInAmplifyMutation,
  useSignInByEmailAmplifyMutation,
} from "@services/api";
import { SignInMethod } from "@utils/constants/enums";
import { showToast } from "@components/CustomToast";

type EmailOTPProps = {
  email: string;
  handleLoginUser: (method: SignInMethod) => void;
  onCanceled: () => void;
};

const EmailOTP: React.FC<EmailOTPProps> = ({ email, handleLoginUser, onCanceled }) => {
  const [otp, setOtp] = useState(Array<string>(6).fill(""));
  const [resendTimer, setResendTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>(Array(6).fill(null));

  const [signInByEmailAmplify] = useSignInByEmailAmplifyMutation();
  const [googleSignIn] = useGoogleSignInAmplifyMutation();
  const [confirmSignIn] = useConfirmSignInMutation();

  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => {
          if (prev === 1) {
            setCanResend(true);
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [resendTimer]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>, otpIndex: number) => {
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      if (otp[otpIndex]) {
        setOtp((prev) => {
          return prev.map((val, index) => {
            return index === otpIndex ? "" : val;
          });
        });
        if (otpIndex > 0) {
          inputRefs.current[otpIndex - 1]?.focus();
        }
      }
    }
  };

  const handleOTPChange = (e: React.ChangeEvent<HTMLInputElement>, otpIndex: number) => {
    e.preventDefault();

    const { value } = e.target;
    setOtp((prev) => {
      return prev.map((_, index) => {
        return index === otpIndex ? value : prev[index];
      });
    });

    if (value && otpIndex < 7) {
      inputRefs.current[otpIndex + 1]?.focus();
    }
  };

  const handleConfirmEmail = async () => {
    const code = otp.join("");

    const confirmSignInResponse = await confirmSignIn({ code });
    if (confirmSignInResponse.data) {
      if (confirmSignInResponse.data.nextStep.signInStep === "DONE") {
        handleLoginUser(SignInMethod.EMAIL_OTP);
      }
    }
  };

  const handleResendOTP = async () => {
    if (!canResend) return;

    try {
      const signInResponse = await signInByEmailAmplify({ email });

      if (signInResponse.data) {
        setResendTimer(30);
        setCanResend(false);

        setOtp(Array<string>(6).fill(""));

        inputRefs.current[0]?.focus();

        showToast.success("A new verification code has been sent to your email.", "Code Resent Successfully", {
          position: "top-left",
        });
      }
    } catch (_error) {
      showToast.error("Failed to resend verification code. Please try again.", "Resend Failed", {
        position: "top-left",
      });
    }
  };

  const handleOtpPaste = async (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text");
    const pastedOtp = pastedData.replace(/ /g, "").slice(0, 6).split("");

    setOtp(pastedOtp);
    inputRefs.current[7]?.focus();
  };

  const handleGoogleSignIn = async () => {
    await googleSignIn();
  };

  return (
    <div className={Styles.emailOtp}>
      <div className={Styles.emailOtpContainer}>
        <img src={ReceptoCompleteIcon} alt="" className={Styles.emailOtpContainerReceptoIcon} />
        <span className={Styles.emailOtpHeaderTitle}>Check your email</span>
        <p className={Styles.emailOtpHeaderP}>We've sent a code to {email}</p>
        <div className={Styles.emailOtpContent}>
          <div className={Styles.emailOtpInputs}>
            {otp.map((_, index) => {
              return (
                <input
                  ref={(ref) => (inputRefs.current[index] = ref)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  key={index}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={otp[index]}
                  onChange={(e) => handleOTPChange(e, index)}
                  onPaste={handleOtpPaste}
                />
              );
            })}
          </div>

          <div className={Styles.emailOtpResendSection}>
            <p className={Styles.emailOtpResendText}>
              Didn't receive the code?{" "}
              <button
                type="button"
                className={[Styles.emailOtpResendButton, !canResend ? Styles.disabled : ""].join(" ")}
                onClick={handleResendOTP}
                disabled={!canResend}
              >
                {canResend ? "Resend Code" : `Resend in ${resendTimer}s`}
              </button>
            </p>
          </div>

          <div className={Styles.emailOtpButtons}>
            <button type="submit" className={Styles.emailOtpCancel} onClick={onCanceled}>
              Cancel
            </button>
            <button type="submit" className={Styles.emailOtpVerify} onClick={handleConfirmEmail}>
              Verify
            </button>
          </div>
        </div>
        <div className={Styles.emailOtpLoginOptions}>
          <div className={Styles.emailOtpCreateAccount}>Don't have an account?</div>

          <div className={Styles.emailOtpGoogle} onClick={handleGoogleSignIn}>
            <img className={Styles.emailOtpGoogleImage} src={GoogleIcon} alt="google" />
            <div className={Styles.emailOtpGoogleText}>Sign in with Google</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailOTP;
