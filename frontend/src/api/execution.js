import axiosInstance from "../lib/axios.js";

export const executionApi = {
  runCode: async ({ language, code, input = "" }) => {
    const res = await axiosInstance.post("/execute", {
      language,
      code,
      input,
    });

    return res.data;
  },
};
