import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from "@utils/constants";
import { createSlice, PayloadAction } from "@reduxjs/toolkit/react";
import { logout } from "@store/actions";

const updateAuthToken = <T extends { accessToken?: string }>(store: T, token?: string) => {
  if (token != null) {
    store.accessToken = token;
    localStorage.setItem(ACCESS_TOKEN_KEY, token);
  } else {
    delete store.accessToken;
    localStorage.removeItem(ACCESS_TOKEN_KEY);
  }
};

const updateRefreshToken = <T extends { refreshToken?: string }>(store: T, token?: string) => {
  if (token != null) {
    store.refreshToken = token;
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  } else {
    delete store.refreshToken;
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
};

type UserAuthState = {
  accessToken?: string;
  refreshToken?: string;
};

const userAuthInitialState: UserAuthState = {};

type LoginPayload = {
  accessToken?: string;
  refreshToken?: string;
};

const authSlice = createSlice({
  name: "auth",
  initialState: userAuthInitialState,
  reducers: {
    setAccessToken: (state, action: PayloadAction<string>) => {
      updateAuthToken(state, action.payload);
    },
    setRefreshToken: (state, action: PayloadAction<string>) => {
      updateRefreshToken(state, action.payload);
    },
    login: (state, action: PayloadAction<LoginPayload>) => {
      updateAuthToken(state, action.payload.accessToken);
      updateRefreshToken(state, action.payload.refreshToken);
    },
  },
  extraReducers: (builder) => {
    builder.addCase(logout, (state) => {
      updateAuthToken(state);
      updateRefreshToken(state);
    });
  },
  selectors: {
    isAuthenticated: (state) => !!state.accessToken,
  },
});

export const { setAccessToken, setRefreshToken, login } = authSlice.actions;
export const { isAuthenticated } = authSlice.selectors;
export default authSlice;
