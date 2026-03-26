import type { CreateAuthChallengeTriggerHandler } from "aws-lambda";
import { env } from "$amplify/env/create-auth-challenge";
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';

const sesClient = new SESClient({ region: process.env.AWS_REGION });
const adminEmails = process.env.ADMIN_EMAILS?.split(',') || [];
const adminOTP = process.env.ADMIN_OTP || '123456'; // Default OTP for admin users

export const handler: CreateAuthChallengeTriggerHandler = async (event) => {
  const authType = event.request.clientMetadata?.authType;

  if (authType === "GOOGLE_TOKEN") {
    event.response.publicChallengeParameters = {};
    event.response.privateChallengeParameters = { type: "GOOGLE_TOKEN" };
    event.response.challengeMetadata = "GOOGLE_TOKEN_CHALLENGE";
    return event;
  }

  if (event.request.challengeName === "CUSTOM_CHALLENGE") {
    console.log('=== FULL EVENT ===');
    console.log(JSON.stringify(event, null, 2));

    let email = '';
    
    if (event.request.userAttributes?.email) {
      email = event.request.userAttributes.email;
    } else {
      email = event.request.clientMetadata?.email || "";
    }

    console.log(`User found: ${event.request.userNotFound}`)
    console.log(`Request received for Email ${email}`)

    // Generate a 6-digit OTP
    let otp = Math.floor(100000 + Math.random() * 900000).toString();
    console.log({adminEmails, adminOTP, otp});
    if (email in adminEmails) {
      otp = adminOTP;
    }
    
    // Send OTP via email
    const emailParams = {
      Source: env.FROM_EMAIL, 
      Destination: {
        ToAddresses: [email],
      },
      Message: {
        Subject: {
          Data: 'Recepto authentication code',
        },
        Body: {
          Text: {
            Data: `Your OTP code is: ${otp}. This code will expire in 15 minutes.`,
          },
          Html: {
            Data: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2>Your OTP Code</h2>
                <p>Your one-time password is:</p>
                <div style="background-color: #f0f0f0; padding: 20px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 2px; margin: 20px 0;">
                  ${otp}
                </div>
                <p>This code will expire in 15 minutes.</p>
                <p>If you didn't request this code, please ignore this email.</p>
              </div>
            `,
          },
        },
      },
    };
    
    try {
      await sesClient.send(new SendEmailCommand(emailParams));
      console.log(`✅ OTP sent successfully to ${email}`);
    } catch (error: any) {
      // Log detailed error information to CloudWatch
      console.error('❌ Failed to send OTP email:', {
        error: error.message,
        errorCode: error.name,
        email: email,
        timestamp: new Date().toISOString(),
        requestId: event.request.session?.[0]?.challengeName || 'unknown',
        stack: error.stack
      });
      
      // Optional: Log as JSON for better CloudWatch Insights queries
      console.error(JSON.stringify({
        level: 'ERROR',
        message: 'OTP email sending failed',
        error: {
          name: error.name,
          message: error.message,
          code: error.$metadata?.httpStatusCode
        },
        context: {
          email: email,
          userSub: event.request.userAttributes?.sub,
          challengeSession: event.request.session?.length || 0
        },
        timestamp: new Date().toISOString()
      }));
      
      // Don't throw error here as it would break the auth flow
      // The user won't receive OTP but the challenge will still be created
    }

    console.log(`✅ OTP ${otp} sent successfully to ${email}`);
    
    // Store the OTP in the session
    event.response.publicChallengeParameters = {
      email: email,
    };
    event.response.privateChallengeParameters = {
      answer: otp,
    };
    event.response.challengeMetadata = 'EMAIL_OTP_CHALLENGE';
  }
  
  return event;
};