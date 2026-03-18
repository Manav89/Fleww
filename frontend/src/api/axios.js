import axios from "axios";
import { getToken } from "../utils/authStorage";

// Named Export: used as import { BASE_URL } from '../api'
export const BASE_URL = "http://localhost:5000";

const API = axios.create({
  baseURL: `${BASE_URL}/api`,
  withCredentials: true,
});

API.interceptors.request.use((req) => {
  const token = getToken();
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

// Default Export: used as import api from '../api'
export default API;
