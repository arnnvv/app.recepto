import { defineAuth, secret } from "@aws-amplify/backend";
import { createAuthChallenge } from "../functions/create-auth-challenge/resource";
import { defineAuthChallenge } from "./define-auth-challenge/resource";
import { verifyAuthChallengeResponse } from "./verify-auth-challenge-response/resource";
import { preSignUp } from "./pre-signup/resource";

/**
 * Define and configure your auth resource
 * @see https://docs.amplify.aws/gen2/build-a-backend/auth
 */

export const auth = defineAuth({
  loginWith: {
    email: true,
    externalProviders: {
      google: {
        clientId: secret("GOOGLE_CLIENT_ID"),
        clientSecret: secret("GOOGLE_CLIENT_SECRET"),
        scopes: ["email"],
      },
      callbackUrls: [
        "http://localhost:5173/login",
        "http://localhost:5173/register",
        "https://staging.recepto.ai/login",
        "https://staging.recepto.ai/register",
        "https://app.recepto.ai/login",
        "https://app.recepto.ai/register",
      ],
      logoutUrls: [
        "http://localhost:5173/login",
        "https://staging.recepto.ai/login",
        "https://app.recepto.ai/login",
      ],
    },
  },
  triggers: {
    preSignUp,
    createAuthChallenge,
    defineAuthChallenge,
    verifyAuthChallengeResponse,
  },
  senders: {
    email: {
      fromEmail: process.env.VITE_OTP_SENDER_EMAIL || "",
    },
  },
  access: (allow: any) => [
    allow.resource(createAuthChallenge).to(["manageUsers"]),
  ],
});
