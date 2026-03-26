import { StoreEnhancer, Action } from "@reduxjs/toolkit";
import * as Sentry from "@sentry/react";
import type { AppState } from "@store";
import { login, setAccessToken, setRefreshToken } from "@store/slices/auth";
import { updateQr, WhatsappState } from "@store/slices/whatsapp";

const REDACTED_TEXT = "----REDACTED----";
const identityEnhancer: StoreEnhancer = (next) => next;

// TODO: Find a better way to redact sensitive information from the state and actions
export const sentryReduxEnhancer: StoreEnhancer = import.meta.env.DEV
  ? identityEnhancer
  : Sentry.createReduxEnhancer({
      // Redact sensitive information from the state
      stateTransformer: (state: AppState) => {
        const transformedState: AppState = {
          ...state,
          auth: {
            accessToken: REDACTED_TEXT,
            refreshToken: REDACTED_TEXT,
          },
          whatsapp: state.whatsapp.map((whatsapp: WhatsappState) => ({
            ...whatsapp,
            qr: REDACTED_TEXT,
          })),
        };
        return transformedState;
      },
      // Redact sensitive information from the action
      actionTransformer: (action: Action) => {
        if (login.match(action)) {
          return {
            ...action,
            payload: {
              ...action.payload,
              accessToken: REDACTED_TEXT,
              refreshToken: REDACTED_TEXT,
            },
          };
        }
        if (setAccessToken.match(action)) {
          return {
            ...action,
            payload: REDACTED_TEXT,
          };
        }
        if (setRefreshToken.match(action)) {
          return {
            ...action,
            payload: REDACTED_TEXT,
          };
        }
        if (updateQr.match(action)) {
          return {
            ...action,
            payload: REDACTED_TEXT,
          };
        }
        return action;
      },
    });
