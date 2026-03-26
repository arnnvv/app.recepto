import type { VerifyAuthChallengeResponseTriggerHandler } from "aws-lambda";
import { OAuth2Client } from "google-auth-library";

export const handler: VerifyAuthChallengeResponseTriggerHandler = async (event) => {
  const { request, response } = event;
  const challengeType = request.privateChallengeParameters?.type;

  if (challengeType === "GOOGLE_TOKEN") {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      console.error("GOOGLE_CLIENT_ID not configured for verify-auth-challenge-response");
      response.answerCorrect = false;
      return event;
    }

    try {
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({
        idToken: request.challengeAnswer,
        audience: clientId,
      });
      const payload = ticket.getPayload();
      if (payload?.email) {
        response.answerCorrect = true;
      } else {
        response.answerCorrect = false;
      }
    } catch {
      response.answerCorrect = false;
    }
    return event;
  }

  if (request.privateChallengeParameters.answer === request.challengeAnswer) {
    response.answerCorrect = true;
  } else {
    response.answerCorrect = false;
  }

  return event;
};