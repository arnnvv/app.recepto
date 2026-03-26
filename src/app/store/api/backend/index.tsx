import { createApi } from "@reduxjs/toolkit/query/react";
import { customBackendQueryWithRetry } from "../utils/base-query";

const backendApi = createApi({
  reducerPath: "backend",
  baseQuery: customBackendQueryWithRetry,
  endpoints: () => ({}),
});

export default backendApi;
