// Empty account details, kept apart from initial-cache.ts so the dashboard
// can import them without pulling the cache types (and cron-parser) into
// the UI bundle.
export const InitialAccountInfoRes = {
  email: "",
  phone: "",
  user_id: "",
  wallet: "",
  is_verified: false,
  is_active: false,
  last_activity: 0,
};
