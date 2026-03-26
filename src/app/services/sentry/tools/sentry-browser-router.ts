import * as Sentry from "@sentry/react";
import { createBrowserRouter } from "react-router-dom";

export const sentryCreateBrowserRouter = import.meta.env.DEV
  ? createBrowserRouter
  : Sentry.wrapCreateBrowserRouterV6(createBrowserRouter);
