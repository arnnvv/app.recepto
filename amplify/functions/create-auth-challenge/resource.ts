import { defineFunction } from "@aws-amplify/backend";

export const createAuthChallenge = defineFunction({
  name: "create-auth-challenge",
  resourceGroupName: "auth",
  environment: {
    FROM_EMAIL: process.env.VITE_OTP_SENDER_EMAIL || "",
  },
});
