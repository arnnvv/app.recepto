import { Group } from "@app/types";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { Platform, PlatformStatus } from "@utils/constants/enums";

// Connvert it to a list when multiple whatsapp is added
export type WhatsappState = {
  id: string;
  qrCode?: string;
  type: Platform;
  state: PlatformStatus;
  allowedGroups: Group[];
  allGroups: Group[];
  // leads: number;
};

type WhatsappStoreState = WhatsappState[];

const initialWhatsappState: WhatsappStoreState = [];

const whatsappSlice = createSlice({
  name: "whatsapp",
  initialState: initialWhatsappState,
  reducers: {
    updateWhatsappChannel: (state, action: PayloadAction<WhatsappState>) => {
      for (const whatsapp of state) {
        if (whatsapp.id === action.payload.id) {
          Object.assign(whatsapp, action.payload);
          return;
        }
      }
      state.push(action.payload);
    },
    updateQr: (state, action: PayloadAction<Pick<WhatsappState, "id" | "qrCode">>) => {
      const index = state.findIndex((whatsapp) => whatsapp.id === action.payload.id);
      if (index !== -1) {
        state[index].qrCode = action.payload.qrCode;
      }
    },
    clearQr: (state, action: PayloadAction<string>) => {
      const index = state.findIndex((whatsapp) => whatsapp.id === action.payload);
      if (index !== -1) {
        delete state[index].qrCode;
      }
    },
    updateStatus: (state, action: PayloadAction<Pick<WhatsappState, "id" | "state">>) => {
      const index = state.findIndex((whatsapp) => whatsapp.id === action.payload.id);
      if (index !== -1) {
        state[index].state = action.payload.state;
      }
    },
    setAllowedGroups: (state, action: PayloadAction<Pick<WhatsappState, "id" | "allowedGroups">>) => {
      const index = state.findIndex((whatsapp) => whatsapp.id === action.payload.id);
      if (index !== -1) {
        state[index].allowedGroups = action.payload.allowedGroups;
      }
    },
    setAllGroups: (state, action: PayloadAction<Pick<WhatsappState, "id" | "allGroups">>) => {
      const index = state.findIndex((whatsapp) => whatsapp.id === action.payload.id);
      if (index !== -1) {
        state[index].allGroups = action.payload.allGroups;
      }
    },
    // setWhatsappLeads: (
    //   state,
    //   action: PayloadAction<Pick<WhatsappState, "id" | "leads">>
    // ) => {
    //   const index = state.findIndex(
    //     (whatsapp) => whatsapp.id === action.payload.id
    //   );
    //   if (index !== -1) {
    //     state[index].leads = action.payload.leads;
    //   }
    // },
  },
  selectors: {
    // temporary selector to get the first whatsapp status ( later it will by dynamic on user's request)
    selectWhatsappStatus: (whatsappState) => whatsappState?.at(0)?.state ?? PlatformStatus.INEXISTENT,
    selectWhatsappQr: (whatsappState) => whatsappState?.at(0)?.qrCode,
    selectWhatsappChannelId: (whatsappState) => whatsappState?.at(0)?.id,
    // selectWhatsappLeadsCount: (whatsappState) => whatsappState?.at(0)?.leads,
  },
});

export const {
  clearQr,
  updateQr,
  updateStatus,
  setAllGroups,
  setAllowedGroups,
  updateWhatsappChannel,
  // setWhatsappLeads,
} = whatsappSlice.actions;
export const {
  selectWhatsappStatus,
  selectWhatsappQr,
  selectWhatsappChannelId,
  // selectWhatsappLeadsCount,
} = whatsappSlice.selectors;
export default whatsappSlice;
