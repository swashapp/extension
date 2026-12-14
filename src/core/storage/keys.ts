export const LOCAL_STORAGE_KEYS = {
  COORDINATOR: "appcoordinator",
  CONFIGURATION: "configuration",
  CACHE: "cache",
  WALLET: "wallet",
  PRIVACY: "privacy",
  PREFERENCES: "preference",
} as const;

export const SESSION_STORAGE_KEYS = {
  AJAX_RECORDING: "swash_ajax_recording",
  AJAX_TABS: "swash_ajax_tabs",
  OAUTH_TABS: "swash_oauth_tabs",
} as const;
