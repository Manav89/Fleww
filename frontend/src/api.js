import axios from "axios";
import { BASE_URL } from "./config"; 
import { getToken, getUserInfo } from "./utils/authStorage";

// ADD THIS LINE: This re-exports the URL so other files can see it
export { BASE_URL }; 

const API = axios.create({
  baseURL: `${BASE_URL}/api`,
  withCredentials: true,
});

API.interceptors.request.use((req) => {
  let token = getToken();

  if (!token) {
    const userInfo = getUserInfo();
    if (userInfo) {
      token = JSON.parse(userInfo).token;
    }
  }

  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  } 
  
  return req;
});

export default API;
