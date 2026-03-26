import { Amplify } from "aws-amplify";
import outputs from "./amplify_outputs.json";
import {
  autoSignIn,
  confirmSignUp,
  fetchAuthSession,
  getCurrentUser,
  signUp,
  SignUpOutput,
  signInWithRedirect,
  signIn,
  resetPassword,
  confirmResetPassword,
  signOut,
  confirmSignIn,
} from "aws-amplify/auth";
import { LOGIN_ROUTE } from "@utils/constants";

Amplify.configure(outputs);

export type SignUpStep = SignUpOutput["nextStep"]["signUpStep"] | "INITIAL";
export const confirmSignInAmplify = async (code: string) => {
  const response = await confirmSignIn({
    challengeResponse: code,
  });
  return response;
};
export const signUpWithEmailAmplify = async (
  email: string,
  password: string
) => {
  const response = await signUp({
    username: email,
    password: password,
    options: {
      userAttributes: {
        email: email,
      },
      autoSignIn: {
        authFlowType: "USER_SRP_AUTH",
      },
    },
  });
  return response;
};

export const confirmSignUpAmplify = async (email: string, code: string) => {
  const response = await confirmSignUp({
    username: email,
    confirmationCode: code,
  });
  return response;
};

export const autoSignInAmplify = async () => {
  const response = await autoSignIn();
  return response;
};

export const signInWithGoogleAmplify = async (options?: { loginHint?: string }) => {
  const response = await signInWithRedirect({
    provider: "Google",
    options: options?.loginHint ? { loginHint: options.loginHint } : undefined,
  });
  return response;
};

export const signInWithGoogleCredentialAmplify = async (credential: string) => {
  const payload = JSON.parse(atob(credential.split(".")[1]));
  const email = payload.email;
  if (!email || typeof email !== "string") {
    throw new Error("Invalid Google credential: missing email");
  }

  try {
    await signUp({
      username: email,
      password: `Gs1!${crypto.randomUUID().replace(/-/g, "")}`,
      options: {
        userAttributes: { email },
      },
    });
  } catch (err) {
    if (err instanceof Error && err.name !== "UsernameExistsException") {
      throw err;
    }
  }

  const signInResponse = await signIn({
    username: email,
    options: {
      authFlowType: "CUSTOM_WITHOUT_SRP",
      clientMetadata: { authType: "GOOGLE_TOKEN" },
    },
  });

  if (signInResponse.nextStep?.signInStep === "CONFIRM_SIGN_IN_WITH_CUSTOM_CHALLENGE") {
    await confirmSignIn({ challengeResponse: credential });
  } else {
    throw new Error("Expected custom challenge from Google sign-in");
  }
};

export const signInWithEmailAmplify = async (
  email: string
  // password: string
) => {
  try {
    await signUp({
      username: email,
      password: "TempPassword123!",
      options: {
        userAttributes: {
          email: email,
        },
      },
    });
  } catch (error) {
    if (error instanceof Error && error.name === "UsernameExistsException") {
      console.log("User already exists, proceeding to signIn");
    } else {
      console.error("SignUp error:", error);
    }
  }

  const response = await signIn({
    username: email,
    // password: password,
    options: {
      authFlowType: "CUSTOM_WITHOUT_SRP",
      preferredChallenge: "EMAIL_OTP",
      clientMetadata: {
        email: email,
      },
    },
  });
  return response;
};

export const fetchUserAuthSession = async () => {
  const response = await getCurrentUser();
  return response;
};

export const fetchSessionIdToken = async () => {
  const response = await fetchAuthSession(); // throws AuthError when session information cannot be refreshed
  return response.tokens?.idToken?.toString();
};

export const sendForgotPasswordCode = async (email: string) => {
  const response = await resetPassword({
    username: email,
  });
  return response;
};

export const updatePassword = async (
  email: string,
  code: string,
  password: string
) => {
  await confirmResetPassword({
    username: email,
    confirmationCode: code,
    newPassword: password,
  });
};

export const signOutUser = async () => {
  await signOut({
    global: true,
    oauth: { redirectUrl: LOGIN_ROUTE },
  });
};
