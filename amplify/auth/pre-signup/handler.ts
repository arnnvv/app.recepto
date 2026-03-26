import type { PreSignUpTriggerHandler } from "aws-lambda"

export const handler: PreSignUpTriggerHandler = async (event) => {
    console.log('=== PRE SIGNUP TRIGGER ===');
    console.log('Full event:', JSON.stringify(event, null, 2));

    const { request, response } = event;

    // Get the email from signup request
    const email = request.userAttributes.email;
    console.log('User signing up with email:', email);
    
    // Auto-confirm the user (skip email verification)
    response.autoConfirmUser = true;
    response.autoVerifyEmail = true;

    return event
}