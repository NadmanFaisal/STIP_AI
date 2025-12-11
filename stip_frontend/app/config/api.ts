
const USER_API_BASE = import.meta.env.VITE_USER_API_URL;
const TRAVEL_API_BASE = import.meta.env.VITE_TRAVEL_API_URL;
const ML_API_BASE = import.meta.env.VITE_ML_API_URL;

export const USER_API_URL = `${USER_API_BASE}/api/user`;
export const TRAVEL_API_URL = `${TRAVEL_API_BASE}/api/travel-planner`;
export const ML_API_URL = `${ML_API_BASE}/api/ml`;