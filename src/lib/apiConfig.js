/**
 * Centralised backend configuration.
 *
 * The backend host comes from API_BASE_URL (see .env). Server-side code uses
 * that absolute URL directly.
 *
 * In the browser we call same-origin `/api/v1/...` paths and let Next's
 * rewrite (next.config.mjs) forward them to API_BASE_URL. That keeps the
 * browser off hardcoded hosts and avoids CORS entirely. Setting
 * NEXT_PUBLIC_API_BASE_URL explicitly still overrides this for deployments
 * that want direct browser-to-backend calls.
 */
const DEFAULT_BACKEND_URL = "https://apsara-backend-production.up.railway.app";
const IS_BROWSER = typeof window !== "undefined";

const API_BASE_URL = IS_BROWSER
  ? (process.env.NEXT_PUBLIC_API_BASE_URL ?? "")
  : (process.env.API_BASE_URL ?? DEFAULT_BACKEND_URL);

export default API_BASE_URL;

/** Host shown in the admin environment readout. */
export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.API_BASE_URL ||
  DEFAULT_BACKEND_URL;

export const API_ENDPOINTS = {
  // ---------- Auth ----------
  LOGIN: `${API_BASE_URL}/api/v1/user/login`,
  REGISTER: `${API_BASE_URL}/api/v1/user/register`,
  VERIFY_EMAIL: `${API_BASE_URL}/api/v1/user/verify`,
  REVERIFY: `${API_BASE_URL}/api/v1/user/reverify`,
  VERIFY_TOKEN: `${API_BASE_URL}/api/v1/user/verify-token`,
  VERIFY_OTP: (email) => `${API_BASE_URL}/api/v1/user/verify-otp/${email}`,
  FORGOT_PASSWORD: `${API_BASE_URL}/api/v1/user/forgot-password`,
  CHANGE_PASSWORD: (email) =>
    `${API_BASE_URL}/api/v1/user/change-password/${email}`,
  LOGOUT: `${API_BASE_URL}/api/v1/user/logout`,
  UPDATE_USER: (userId) => `${API_BASE_URL}/api/v1/user/update/${userId}`,
  GET_USER: (userId) => `${API_BASE_URL}/api/v1/user/get-user/${userId}`,
  DELETE_USER: (userId) =>
    `${API_BASE_URL}/api/v1/user/delete-user/${userId}`,
  REFUND_COINS: (userId) =>
    `${API_BASE_URL}/api/v1/user/refund-coins/${userId}`,
  LATEST_USERS: `${API_BASE_URL}/api/v1/user/latest-users`,
  ALL_USERS: `${API_BASE_URL}/api/v1/user/all-user`,

  // ---------- Products / Ads ----------
  GET_ALL_PRODUCTS: `${API_BASE_URL}/api/v1/product/getallproducts`,
  GET_PRODUCT: (productId) =>
    `${API_BASE_URL}/api/v1/product/${encodeURIComponent(productId)}`,
  SEARCH_PRODUCTS: `${API_BASE_URL}/api/v1/product/search`,
  MY_ADS: `${API_BASE_URL}/api/v1/product/user/my-ads`,
  DELETE_AD: (adId) => `${API_BASE_URL}/api/v1/product/delete/${adId}`,
  ADD_AD: `${API_BASE_URL}/api/v1/product/add`,
  UPDATE_AD: (adId) => `${API_BASE_URL}/api/v1/product/update/${adId}`,
  ADMIN_ALL_ADS: `${API_BASE_URL}/api/v1/product/admin/all-ads`,
  ADMIN_USER_ADS: (userId) =>
    `${API_BASE_URL}/api/v1/product/admin/user-ads/${userId}`,
  ADMIN_APPROVE_AD: (adId) =>
    `${API_BASE_URL}/api/v1/product/admin/approve/${adId}`,
  ADMIN_REJECT_AD: (adId) =>
    `${API_BASE_URL}/api/v1/product/admin/reject/${adId}`,
  ADMIN_UPDATE_AD: (adId) =>
    `${API_BASE_URL}/api/v1/product/admin/update/${adId}`,

  // ---------- Contact ----------
  SEND_EMAIL: `${API_BASE_URL}/api/v1/contact/send-email`,

  // ---------- Platform settings ----------
  ADMIN_SETTINGS: `${API_BASE_URL}/api/v1/settings`,
  ADMIN_UPDATE_WELCOME_COINS: `${API_BASE_URL}/api/v1/settings/welcome-coins`,

  // ---------- Payments / Coins ----------
  GET_COINS: `${API_BASE_URL}/api/v1/payment/get-coins`,
  GET_USED_COINS: `${API_BASE_URL}/api/v1/payment/get-used-coins`,
  ADMIN_USER_COIN_USAGE: (userId) =>
    `${API_BASE_URL}/api/v1/payment/admin/user-coin-usage/${userId}`,
  ADMIN_COIN_TRANSACTIONS: `${API_BASE_URL}/api/v1/payment/admin/coin-transactions`,

  // ---------- Location ----------
  GET_STATES: `${API_BASE_URL}/api/v1/location/states`,
  GET_CITIES: (stateName) =>
    `${API_BASE_URL}/api/v1/location/states/${stateName}/cities`,
  GET_LOCATIONS: `${API_BASE_URL}/api/v1/location/locations`,
  GET_LOCATIONS_WITH_PARAMS: (stateName, cityName) =>
    `${API_BASE_URL}/api/v1/location/locations?stateName=${stateName}&cityName=${cityName}`,
  GET_SEO: (stateName, cityName) =>
    `${API_BASE_URL}/api/v1/location/seo?stateName=${stateName}&cityName=${cityName}`,
  GET_TOP_CITIES_BY_STATE: (stateName) =>
    `${API_BASE_URL}/api/v1/location/top-cities-by-state?stateName=${stateName}`,
  TOP_CITIES: `${API_BASE_URL}/api/v1/location/top-cities`,
  ADMIN_TOGGLE_TOP_CITY: `${API_BASE_URL}/api/v1/location/admin/toggle-top-city`,
  ADMIN_ADD_STATE: `${API_BASE_URL}/api/v1/location/admin/add-state`,
  ADMIN_ADD_CITY: `${API_BASE_URL}/api/v1/location/admin/add-city`,
  ADMIN_DELETE_STATE: (stateId) =>
    `${API_BASE_URL}/api/v1/location/admin/delete-state/${stateId}`,
  ADMIN_DELETE_CITY: `${API_BASE_URL}/api/v1/location/admin/delete-city`,
  ADMIN_ADD_LOCATION: `${API_BASE_URL}/api/v1/location/admin/add-location`,
  ADMIN_DELETE_LOCATION: `${API_BASE_URL}/api/v1/location/admin/delete-location`,
  ADMIN_UPDATE_SEO: `${API_BASE_URL}/api/v1/location/admin/update-seo`,

  // ---------- SEO ----------
  GET_SEO_DATA: `${API_BASE_URL}/api/v1/seo`,
  ADMIN_UPDATE_SEO_DATA: `${API_BASE_URL}/api/v1/seo/admin/update`,
  ADMIN_GET_ALL_SEO: `${API_BASE_URL}/api/v1/seo/admin/all`,
  ADMIN_DELETE_SEO: (id) => `${API_BASE_URL}/api/v1/seo/admin/${id}`,
  RESOLVE_SEO_BY_PATH: (path) =>
    `${API_BASE_URL}/api/v1/seo/resolve?path=${encodeURIComponent(path)}`,
  PRERENDER_BY_PATH: (path) =>
    `${API_BASE_URL}/prerender${path.startsWith("/") ? path : `/${path}`}`,

  // ---------- Banners ----------
  BANNER_GET: `${API_BASE_URL}/api/v1/banner`,
  ADMIN_BANNER_UPSERT: `${API_BASE_URL}/api/v1/banner/admin/upsert`,
  ADMIN_BANNERS_ALL: `${API_BASE_URL}/api/v1/banner/admin/all`,
  ADMIN_BANNER_DELETE: (id) => `${API_BASE_URL}/api/v1/banner/admin/${id}`,
};
