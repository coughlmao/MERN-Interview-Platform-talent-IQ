import { fetchApi } from "../lib/api.js";

export const askAIAssistant = async (requestPayload) => {
  return fetchApi("/assist/ask", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestPayload),
  });
};
