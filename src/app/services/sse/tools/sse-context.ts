import { RequireAllOrNone } from "@utils/type";
import React from "react";
import type { SSEState } from "./sse-state";

const defaultSSEContextValue: RequireAllOrNone<SSEState> = {};

export const SSEContext = React.createContext<RequireAllOrNone<SSEState>>(defaultSSEContextValue);
