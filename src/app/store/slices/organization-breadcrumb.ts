import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { UserRole } from "@utils/constants/enums"; // Update the path to the correct location of the enums file

export type OrganizationCrumbItem = {
  name: string;
  photo_url: string;
  role: UserRole;
};

const initialOrganizationBreadcrumbState: OrganizationCrumbItem = {
  name: "",
  photo_url: "",
  role: UserRole.USER,
};

const organizationBreadcrumbSlice = createSlice({
  name: "organizationBreadcrumb",
  initialState: initialOrganizationBreadcrumbState,
  reducers: {
    setOrganizationBreadcrumb: (state, action: PayloadAction<OrganizationCrumbItem>) => {
      if (state.name !== action.payload.name || !state.name) {
        Object.assign(state, action.payload);
      }
    },
    unsetOrganizationBreadcrumb: (state) => {
      Object.assign(state, initialOrganizationBreadcrumbState);
    },
  },
  selectors: {
    selectOrganizationBreadcrumb: (organizationBreadcrumbState: OrganizationCrumbItem) => organizationBreadcrumbState,
  },
});

export const { setOrganizationBreadcrumb, unsetOrganizationBreadcrumb } = organizationBreadcrumbSlice.actions;
export const { selectOrganizationBreadcrumb } = organizationBreadcrumbSlice.selectors;
export default organizationBreadcrumbSlice;
