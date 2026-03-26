import { createSlice, PayloadAction } from "@reduxjs/toolkit";

const SMART_BUILDER_LAST_LOGIN_KEY = "smart_builder_last_login";

const loadFromStorage = <T>(key: string, defaultValue: T): T => {
  try {
    const serializedValue = localStorage.getItem(key);
    if (serializedValue) {
      return JSON.parse(serializedValue);
    }
  } catch (e) {
    console.error(`Error loading ${key} from localStorage:`, e);
  }
  return defaultValue;
};

const saveToStorage = <T>(key: string, value: T) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Error saving ${key} to localStorage:`, e);
  }
};

const loadSmartBuilderLastLoginFromStorage = (): string => loadFromStorage<string>(SMART_BUILDER_LAST_LOGIN_KEY, "");

type GlobalStateType = {
  smartBuilderFirstTimeOpen: boolean;
  playLibraryOpen: boolean;
  smartBuilderLastLogin: string;
  lastNotificationDate: string;
  isChatbotOpen: boolean;
};

const initialGlobalState: GlobalStateType = {
  smartBuilderFirstTimeOpen: false,
  playLibraryOpen: false,
  smartBuilderLastLogin: loadSmartBuilderLastLoginFromStorage(),
  lastNotificationDate: loadFromStorage<string>("lastNotificationDate", ""),
  isChatbotOpen: false,
};

const globalStateSlice = createSlice({
  name: "globalState",
  initialState: initialGlobalState,
  reducers: {
    setSmartBuilderFirstTimeOpen: (state, action: PayloadAction<boolean>) => {
      state.smartBuilderFirstTimeOpen = action.payload;
    },
    setSmartBuilderLastLogin: (state, action: PayloadAction<string>) => {
      state.smartBuilderLastLogin = action.payload;
      saveToStorage(SMART_BUILDER_LAST_LOGIN_KEY, action.payload);
    },
    setLastNotificationDate: (state, action: PayloadAction<string>) => {
      state.lastNotificationDate = action.payload;
      saveToStorage("lastNotificationDate", action.payload);
    },
    setPlayLibraryOpen: (state, action: PayloadAction<boolean>) => {
      state.playLibraryOpen = action.payload;
    },
    setIsChatbotOpen: (state, action: PayloadAction<boolean>) => {
      state.isChatbotOpen = action.payload;
    },
  },
});

export const {
  setSmartBuilderFirstTimeOpen,
  setSmartBuilderLastLogin,
  setPlayLibraryOpen,
  setIsChatbotOpen,
  setLastNotificationDate,
} = globalStateSlice.actions;
export default globalStateSlice;
