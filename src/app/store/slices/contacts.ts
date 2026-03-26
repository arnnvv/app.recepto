import { createSlice } from "@reduxjs/toolkit";

const contactsSlice = createSlice({
  name: "contacts",
  initialState: {
    contacts: 0,
  },
  reducers: {
    incrementContacts: (state) => {
      state.contacts = state.contacts + 1;
    },
    setContacts: (state, action) => {
      state.contacts = action.payload;
    },
  },
});

export const { incrementContacts, setContacts } = contactsSlice.actions;
export default contactsSlice;
