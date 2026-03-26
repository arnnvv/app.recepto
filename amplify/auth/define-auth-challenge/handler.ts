import type { DefineAuthChallengeTriggerHandler } from "aws-lambda"

export const handler: DefineAuthChallengeTriggerHandler = async (event) => {
  console.log('DefineAuthChallenge event:', JSON.stringify(event, null, 2));

  const { request, response } = event;
  
  if (request.session.length === 0) {
    // First attempt - issue custom challenge
    response.challengeName = 'CUSTOM_CHALLENGE';
    response.issueTokens = false;
  } else if (
    request.session.length === 1 &&
    request.session[0].challengeName === 'CUSTOM_CHALLENGE' &&
    request.session[0].challengeResult === true
  ) {
    // Challenge was answered correctly - issue tokens
    response.issueTokens = true;
  } else {
    // Challenge failed
    response.issueTokens = false;
  }
  
  return event;
};