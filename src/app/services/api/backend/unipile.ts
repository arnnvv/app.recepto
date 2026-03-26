import backendApi from "@app/store/api/backend";

const unipileApi = backendApi.injectEndpoints({
  endpoints: (_build) => ({}),
});

export default unipileApi;
