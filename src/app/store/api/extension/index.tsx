import { createApi, fakeBaseQuery } from "@reduxjs/toolkit/query/react";

const extensionApi = createApi({
  reducerPath: "extension",
  baseQuery: fakeBaseQuery(),
  endpoints: () => ({}),
});

export default extensionApi;
