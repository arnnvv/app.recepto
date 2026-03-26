import { ACCESS_TOKEN_KEY, BASE_API_URL } from "@utils/constants";

export const GLOBAL_CONFIG_ENDPOINT = "/v1/outreach/global_config";

export type ReachoutTone = {
  name: string;
  examples: string[];
  active: boolean;
};

export type GlobalConfig = {
  reachout_guidelines: string;
  reachout_tonality: ReachoutTone[];
};

export type GlobalConfigPayload = {
  config: GlobalConfig;
};

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const handleResponse = async (response: Response) => {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errorMessage = payload?.message ?? "Unexpected error while communicating with the server.";
    throw new Error(errorMessage);
  }
  return payload;
};

export const getGlobalConfig = async (): Promise<GlobalConfig> => {
  const url = `${BASE_API_URL}${GLOBAL_CONFIG_ENDPOINT}`;
  // eslint-disable-next-line no-console
  console.log("GET request to:", url);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
    });

    const result = await handleResponse(response);
    // eslint-disable-next-line no-console
    console.log("GET response:", JSON.stringify(result, null, 2));

    // Response structure: { message, data: { config }, metadata }
    const config = result?.data?.config ?? { reachout_guidelines: "", reachout_tonality: [] };
    return config;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to fetch global config", error);
    throw new Error("Unable to fetch template configuration.");
  }
};

export const updateGlobalConfig = async (configData: GlobalConfigPayload): Promise<void> => {
  const url = `${BASE_API_URL}${GLOBAL_CONFIG_ENDPOINT}`;
  // eslint-disable-next-line no-console
  console.log("POST request to:", url);
  // eslint-disable-next-line no-console
  console.log("Request body:", JSON.stringify(configData, null, 2));

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...getAuthHeaders(),
      },
      body: JSON.stringify(configData),
    });

    // eslint-disable-next-line no-console
    console.log("Response status:", response.status);
    await handleResponse(response);
    // eslint-disable-next-line no-console
    console.log("POST request completed successfully");
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to update global config", error);
    throw new Error("Unable to save template configuration.");
  }
};
