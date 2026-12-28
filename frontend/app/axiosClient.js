import axios from "axios";
import { API_BASE_URL } from "./lib/config";

const axiosClient = async (
  path,
  data,
  accessToken = null,
  type = "POST",
  isFormData = false,
) => {
  const endpoint = `${API_BASE_URL}/${path}`;

  const config = {
    headers: {
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
    },
    withCredentials: false,
  };

  try {
    let res;

    switch (type) {
      case "POST":
        res = await axios.post(endpoint, data, config);
        break;
      case "PUT":
        res = await axios.put(endpoint, data, config);
        break;
      case "GET":
        res = await axios.get(endpoint, config);
        break
      case "DELETE":
        res = await axios.delete(endpoint, data, config);
        break
      case "PATCH":
        res = await axios.patch(endpoint, data, config);
        break
    }

    return res.data;
  } catch (err) {
    console.error(`${type} request failed to ${path}`, err.response?.data);
    throw err;
  }
};

export default axiosClient;
