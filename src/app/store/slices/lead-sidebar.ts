import { ContactDetailsPlatforms, EnrichedPersona, SalesLeadCTA, LeadFeedback } from "@app/types";
import type { LeadOutreachStatus } from "@app/types/model/base";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type LeadSidebarItem = {
  isOpen?: boolean;
  leadShortCode?: string;
  leadId?: string;
  outreachStatus?: LeadOutreachStatus | null;
  isDraftOpen?: boolean;
  draftModalData?: {
    profile?: EnrichedPersona;
    cta?: SalesLeadCTA;
    type: ContactDetailsPlatforms;
    index?: number;
  } | null;
  selectedContactIndex?: number;
  isContacted?: boolean;
  isRequestingOpeningNote?: boolean;
  feedback?: LeadFeedback;
};

const initialLeadSidebarState: LeadSidebarItem = {
  isOpen: false,
  isDraftOpen: false,
  draftModalData: null,
  selectedContactIndex: 0,
  isContacted: false,
  isRequestingOpeningNote: false,
};

type OpenLeadSidebarPayload = {
  leadShortCode?: string;
  leadId?: string;
  feedback?: LeadFeedback;
  outreachStatus?: LeadOutreachStatus | null;
};

type SetActiveLeadPayload = {
  leadShortCode: string;
  leadId: string;
  feedback?: LeadFeedback | null;
  outreachStatus?: LeadOutreachStatus | null;
};

type OpenDraftModalPayload = {
  profile?: EnrichedPersona;
  cta?: SalesLeadCTA;
  type: ContactDetailsPlatforms;
  index?: number;
  selectedContactIndex?: number;
};

const leadSidebarSlice = createSlice({
  name: "leadSidebar",
  initialState: initialLeadSidebarState,
  reducers: {
    openLeadSidebar: (state, action: PayloadAction<OpenLeadSidebarPayload>) => {
      state.isOpen = true;
      state.leadShortCode = action.payload.leadShortCode;
      state.leadId = action.payload.leadId;
      state.feedback = action.payload.feedback;
      state.outreachStatus = action.payload.outreachStatus ?? undefined;
    },
    closeLeadSidebar: (state) => {
      state.isOpen = false;
    },
    setActiveLead: (state, action: PayloadAction<SetActiveLeadPayload>) => {
      state.leadShortCode = action.payload.leadShortCode;
      state.leadId = action.payload.leadId;
      state.feedback = action.payload.feedback ?? undefined;
      if (action.payload.outreachStatus !== undefined) {
        state.outreachStatus = action.payload.outreachStatus;
      }
    },

    openDraftModal: (state, action: PayloadAction<OpenDraftModalPayload>) => {
      state.isDraftOpen = true;
      state.draftModalData = action.payload;
    },
    setSelectedContactIndex: (state, action: PayloadAction<number>) => {
      state.selectedContactIndex = action.payload;
    },
    closeDraftModal: (state) => {
      state.isDraftOpen = false;
    },
    setIsContacted: (state, action: PayloadAction<boolean>) => {
      state.isContacted = action.payload;
    },
    setIsRequestingOpeningNote: (state, action: PayloadAction<boolean>) => {
      state.isRequestingOpeningNote = action.payload;
    },
  },
});

export const {
  openLeadSidebar,
  closeLeadSidebar,
  setActiveLead,
  openDraftModal,
  closeDraftModal,
  setSelectedContactIndex,
  setIsContacted,
  setIsRequestingOpeningNote,
} = leadSidebarSlice.actions;
export default leadSidebarSlice;
