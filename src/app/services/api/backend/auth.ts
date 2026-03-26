import { LoginConfirmationCredentials, LoginCredentials, User, UserOptInState, UserContact } from "@app/types";
import backendApi from "@app/store/api/backend";
import { login } from "@app/store/slices/auth";
import { SignUpOutput, AuthError, ConfirmSignUpOutput, SignInOutput, ResetPasswordOutput } from "aws-amplify/auth";
import {
  signUpWithEmailAmplify,
  confirmSignUpAmplify,
  signInWithGoogleAmplify,
  signInWithGoogleCredentialAmplify,
  autoSignInAmplify,
  signInWithEmailAmplify,
  fetchSessionIdToken,
  sendForgotPasswordCode,
  updatePassword,
  signOutUser,
  confirmSignInAmplify,
} from "@services/amplify";

import { logout } from "@store/actions";
import { LeadTriggerFrequency } from "@utils/constants/enums";
import { withQueryFnErrorHandling } from "@app/store/api/utils/queryFn-wrapper";
import { errorPredicates } from "@app/store/api/utils/error-handling";
import { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { deepClone } from "@utils/data-utils/copy";

type UpdateUserPayload = {
  is_email_subscribed?: boolean;
  email_trigger_optin?: boolean;
  email_trigger_optin_frequency?: LeadTriggerFrequency;
  lead_min_score?: number;
  name?: string;
  contact?: UserContact;
  slack_warning_acknowledged?: boolean;
  whatsapp_warning_acknowledged?: boolean;
};

type UpdateUserOptStatePayload = Partial<UserOptInState>;

type ResetPasswordPayload = {
  email: string;
  code: string;
  password: string;
};

type UserResponse = {
  data: User;
  message: string;
};

type UserVerifyResponse = {
  data: {
    access_token: string;
    refresh_token: string;
    user: User;
  };
  message: string;
};

const userApi = backendApi.injectEndpoints({
  endpoints: (build) => ({
    fetchUser: build.query<User, void>({
      query: () => "/v1/user/me",
      transformResponse: (response: UserResponse) => response.data,
    }),
    updateUserSubscription: build.mutation<User, UpdateUserPayload>({
      query: (payload) => ({
        url: "/v1/user",
        method: "PATCH",
        body: payload,
      }),
      transformResponse: (response: UserResponse) => response.data,

      onQueryStarted: async (
        {
          is_email_subscribed,
          email_trigger_optin,
          email_trigger_optin_frequency,
          lead_min_score,
          name,
          contact,
          slack_warning_acknowledged,
          whatsapp_warning_acknowledged,
        },
        { dispatch, queryFulfilled }
      ) => {
        const patchResult = dispatch(
          userApi.util.updateQueryData("fetchUser", undefined, (draft) => {
            if (draft) {
              draft.is_email_subscribed = is_email_subscribed ?? draft.is_email_subscribed;
              draft.lead_trigger_optin_state.subscribed =
                email_trigger_optin ?? draft.lead_trigger_optin_state.subscribed;
              draft.lead_trigger_optin_state.frequency =
                email_trigger_optin_frequency ?? draft.lead_trigger_optin_state.frequency;
              draft.lead_trigger_optin_state.min_score = lead_min_score ?? draft.lead_trigger_optin_state.min_score;
              draft.name = name ?? draft.name;
              draft.contact = contact ?? draft.contact;
              if (slack_warning_acknowledged !== undefined) {
                draft.slack_warning_acknowledged = slack_warning_acknowledged;
              }
              if (whatsapp_warning_acknowledged !== undefined) {
                draft.whatsapp_warning_acknowledged = whatsapp_warning_acknowledged;
              }
            }
          })
        );

        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
    }),

    inviteUser: build.mutation<void, { email: string; role: "user" | "admin" }>({
      query: (payload) => ({
        url: "/v1/user/invite",
        method: "POST",
        body: payload,
      }),
    }),

    disableUser: build.mutation<void, { user_id: string }>({
      query: (payload) => ({
        url: "/v1/user/disable",
        method: "POST",
        body: payload,
      }),
    }),

    removeInactiveUser: build.mutation<void, { user_id: string }>({
      query: (payload) => ({
        url: "/v1/user/remove-inactive",
        method: "POST",
        body: payload,
      }),
    }),

    updateUserOptState: build.mutation<User, UpdateUserOptStatePayload>({
      query: (payload) => ({
        url: "/v1/user/network",
        method: "PATCH",
        body: payload,
      }),
      transformResponse: (response: UserResponse) => response.data,

      onQueryStarted: async ({ slack: slackOptState, whatsapp: whatsappOptState }, { dispatch, queryFulfilled }) => {
        const patchResult = dispatch(
          userApi.util.updateQueryData("fetchUser", undefined, (draft) => {
            if (draft) {
              draft.optin_state.slack = slackOptState ?? draft.optin_state.slack;
              draft.optin_state.whatsapp = whatsappOptState ?? draft.optin_state.whatsapp;
            }
          })
        );

        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
    }),
    confirmSignIn: build.mutation<SignInOutput, { code: string }>({
      queryFn: withQueryFnErrorHandling(async (user, _queryApi, _extraOptions) => {
        try {
          const response = await confirmSignInAmplify(
            user.code
            // user.password
          );
          return { data: response };
        } catch (error) {
          if (error instanceof AuthError) {
            return {
              error: {
                code: error.name,
                status: "FETCH_ERROR",
                error: error.message,
              },
            };
          } else {
            return {
              error: {
                status: "FETCH_ERROR",
                error: "An unexpected error occurred",
              },
            };
          }
        }
      }),
    }),
    signInByEmailAmplify: build.mutation<SignInOutput, Omit<LoginCredentials, "password">>({
      extraOptions: {
        authenticated: false,
      },
      queryFn: withQueryFnErrorHandling(async (user, _queryApi, _extraOptions) => {
        try {
          const response = await signInWithEmailAmplify(
            user.email
            // user.password
          );
          return { data: response };
        } catch (error) {
          if (error instanceof AuthError) {
            return {
              error: {
                code: error.name,
                status: "FETCH_ERROR",
                error: error.message,
              },
            };
          } else {
            return {
              error: {
                status: "FETCH_ERROR",
                error: "An unexpected error occurred",
              },
            };
          }
        }
      }),
    }),

    signUpByEmailAmplify: build.mutation<SignUpOutput, LoginCredentials>({
      extraOptions: {
        authenticated: false,
      },
      queryFn: withQueryFnErrorHandling(async (user, _queryApi, _extraOptions) => {
        try {
          const response = await signUpWithEmailAmplify(user.email, user.password);
          return { data: response };
        } catch (error) {
          if (error instanceof AuthError) {
            return {
              error: {
                code: error.name,
                status: "FETCH_ERROR",
                error: error.message,
              },
            };
          } else {
            return {
              error: {
                status: "FETCH_ERROR",
                error: "An unexpected error occurred",
              },
            };
          }
        }
      }),
    }),

    confirmSignUpAmplify: build.mutation<ConfirmSignUpOutput, LoginConfirmationCredentials>({
      extraOptions: {
        authenticated: false,
      },
      queryFn: withQueryFnErrorHandling(async (confirmationCredential, _queryApi, _extraOptions) => {
        try {
          const response = await confirmSignUpAmplify(confirmationCredential.email, confirmationCredential.code);
          return { data: response };
        } catch (error) {
          if (error instanceof AuthError) {
            return {
              error: {
                code: error.name,
                status: "FETCH_ERROR",
                error: error.message,
              },
            };
          } else {
            return {
              error: {
                status: "FETCH_ERROR",
                error: "An unexpected error occurred",
              },
            };
          }
        }
      }),
    }),

    autoSignInAmplify: build.mutation<SignInOutput, void>({
      extraOptions: {
        authenticated: false,
      },
      queryFn: withQueryFnErrorHandling(async (_arg, _queryApi, _extraOptions) => {
        try {
          const response = await autoSignInAmplify();
          return { data: response };
        } catch (error) {
          if (error instanceof AuthError) {
            return {
              error: {
                code: error.name,
                status: "FETCH_ERROR",
                error: error.message,
              },
            };
          } else {
            return {
              error: {
                status: "FETCH_ERROR",
                error: "An unexpected error occurred",
              },
            };
          }
        }
      }),
    }),

    googleSignInAmplify: build.mutation<void, void | { loginHint?: string }>({
      queryFn: withQueryFnErrorHandling(async (arg) => {
        try {
          const response = await signInWithGoogleAmplify(
            typeof arg === "object" && arg?.loginHint ? { loginHint: arg.loginHint } : undefined
          );
          return { data: response };
        } catch (error) {
          if (error instanceof AuthError) {
            return {
              error: {
                code: error.name,
                status: "FETCH_ERROR",
                error: error.message,
              },
            };
          } else {
            return {
              error: {
                status: "FETCH_ERROR",
                error: "An unexpected error occurred",
              },
            };
          }
        }
      }),
    }),

    googleSignInWithCredentialAmplify: build.mutation<void, string>({
      queryFn: withQueryFnErrorHandling(async (credential) => {
        try {
          await signInWithGoogleCredentialAmplify(credential);
          return { data: undefined as void };
        } catch (error) {
          if (error instanceof AuthError) {
            return {
              error: {
                code: error.name,
                status: "FETCH_ERROR",
                error: error.message,
              },
            };
          } else {
            return {
              error: {
                status: "FETCH_ERROR",
                error: "An unexpected error occurred",
              },
            };
          }
        }
      }),
    }),

    sendForgotPasswordCodeAmplify: build.mutation<ResetPasswordOutput, string>({
      queryFn: withQueryFnErrorHandling(async (email: string) => {
        try {
          const response = await sendForgotPasswordCode(email);
          return { data: response };
        } catch (error) {
          if (error instanceof AuthError) {
            return {
              error: {
                code: error.name,
                status: "FETCH_ERROR",
                error: error.message,
              },
            };
          } else {
            return {
              error: {
                status: "FETCH_ERROR",
                error: "An unexpected error occurred",
              },
            };
          }
        }
      }),
    }),

    resetPasswordAmplify: build.mutation<void, ResetPasswordPayload>({
      queryFn: withQueryFnErrorHandling(async (passwordCredentials) => {
        try {
          const response = await updatePassword(
            passwordCredentials.email,
            passwordCredentials.code,
            passwordCredentials.password
          );
          return { data: response };
        } catch (error) {
          if (error instanceof AuthError) {
            return {
              error: {
                code: error.name,
                status: "FETCH_ERROR",
                error: error.message,
              },
            };
          } else {
            return {
              error: {
                status: "FETCH_ERROR",
                error: "An unexpected error occurred",
              },
            };
          }
        }
      }),
    }),

    signOutUserAmplify: build.mutation<void, void>({
      extraOptions: {
        authenticated: true,
      },
      queryFn: withQueryFnErrorHandling(async (_user, _queryApi, _extraOptions) => {
        try {
          const response = await signOutUser();
          return { data: response };
        } catch (_error) {
          return {
            error: {
              status: "FETCH_ERROR",
              error: "An unexpected error occurred",
            },
          };
        }
      }),
    }),

    loginUserV2: build.mutation<User, void>({
      extraOptions: {
        ignoreErrorPredicate: errorPredicates.errorCode("UserNotLoggedIn"),
      },
      queryFn: withQueryFnErrorHandling(async (_arg, _queryApi, _extraOptions, fetchWithBQ) => {
        let authToken: string | undefined;
        try {
          authToken = await fetchSessionIdToken();
        } catch (error) {
          if (error instanceof AuthError) {
            return {
              error: {
                code: error.name,
                status: "FETCH_ERROR",
                error: error.message,
              },
            };
          }
        }

        if (authToken == null) {
          return {
            error: {
              code: "UserNotLoggedIn",
              error: "User not logged in",
              status: "FETCH_ERROR",
            },
          };
        }
        const response = await fetchWithBQ({
          url: "/v2/auth/verify",
          method: "POST",
          body: { id_token: authToken },
        });

        if (response.error) {
          let modifiedError: FetchBaseQueryError = deepClone(response.error);
          if (response.error.status === 403) {
            modifiedError.data = "Sorry! you are not registered with us for pilot, please join waitlist to get access.";
          }

          // incase when auth token is expired
          if (response.error.status === 401) {
            _queryApi.dispatch(logout());
            modifiedError.data = "User not logged in";
          }
          await signOutUser();
          return {
            code: modifiedError.status,
            status: "FETCH_ERROR",
            error: modifiedError,
          };
        } else {
          const userVerify = response.data as UserVerifyResponse;
          if (userVerify.data == null) {
            await signOutUser();
            return {
              error: {
                status: "FETCH_ERROR",
                error: userVerify.message,
              },
            };
          }
          const { user, access_token, refresh_token } = userVerify.data;
          _queryApi.dispatch(
            login({
              accessToken: access_token,
              refreshToken: refresh_token,
            })
          );
          return { data: user };
        }
      }),
    }),
  }),
});

export const {
  useFetchUserQuery,
  useAutoSignInAmplifyMutation,
  useGoogleSignInAmplifyMutation,
  useGoogleSignInWithCredentialAmplifyMutation,
  useSignInByEmailAmplifyMutation,
  useSignUpByEmailAmplifyMutation,
  useConfirmSignUpAmplifyMutation,
  useConfirmSignInMutation,
  useSendForgotPasswordCodeAmplifyMutation,
  useResetPasswordAmplifyMutation,
  useSignOutUserAmplifyMutation,
  useLoginUserV2Mutation,
  useUpdateUserSubscriptionMutation,
  useInviteUserMutation,
  useDisableUserMutation,
  useRemoveInactiveUserMutation,
  useUpdateUserOptStateMutation,
} = userApi;
export default userApi;
