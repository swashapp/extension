type TestWindow = Window & {
  __uiCalls?: string[];
  __uiRejectRestore?: boolean;
  __uiPrivacyCalls?: string[];
  __uiRejectPrivacy?: boolean;
  // Every call to a helper in `responses`, as `helper.method` and params.
  __uiHelperCalls?: { name: string; params: unknown[] }[];
  __uiReject?: string[];
  __uiHold?: string[];
  // Per-test answers by `helper.method`, which take precedence.
  __uiRespond?: Record<string, unknown>;
  __uiRelease?: () => void;
  __uiCoordinator?: Record<string, unknown>;
  // Changes a coordinator value and reports it, as another page would.
  __uiSetCoordinator?: (key: string, value: unknown) => void;
  __uiStorageChange?: (changes: object) => void;
};

const masks: string[] = [];
const filters: string[] = [];
// Saved ad settings, so the Earn from ads page reads back what it set.
let adsStatus = { fullscreen: false, notification: false, integrated: false };
const adsFilters: string[] = [];
// The saved coordinator values; a test replaces some with `__uiCoordinator`.
const coordinator: Record<string, unknown> = {
  isActive: true,
  ...(window as TestWindow).__uiCoordinator,
};
const setCoordinator = (key: string, value: unknown) => {
  coordinator[key] = value;
  (window as TestWindow).__uiStorageChange?.({ appcoordinator: {} });
};
(window as TestWindow).__uiSetCoordinator = setCoordinator;

export const SYNTHETIC_WALLET = `0x${"a".repeat(40)}`;

// Synthetic answers for the helpers the fixtures use; a value that is a
// function is called with the params.
const responses: Record<string, Record<string, unknown>> = {
  ads: { getAdSlot: { uuid: undefined } },
  backup: { download: undefined, uploadToCloud: undefined },
  cache: {
    getData: { country_code: "US" },
    get: "synthetic-device",
    setTempEmail: undefined,
    setDeviceKey: undefined,
  },
  coordinator: {
    isReady: true,
    // Chrome delivers a value that was never set as null.
    get: (key: string) => coordinator[key] ?? null,
    set: setCoordinator,
    openPendingFlow: undefined,
  },
  earn: { getOffers: { data: [] }, getHistory: { data: [], total: 0 } },
  payment: {
    getBalance: { balance: 1000, balanceInUSD: 50 },
    getWithdrawInfo: {
      networks: [
        {
          id: "137",
          name: "Synthetic network",
          icon: "",
          explorer: "https://explorer.example.test/tx/",
          paymentContract: SYNTHETIC_WALLET,
          tokens: [
            {
              id: "1",
              min: 100,
              fee: 5,
              name: "SYN",
              decimals: 18,
              address: `0x${"b".repeat(40)}`,
              native: false,
              icon: "",
              path: [],
              feePath: [],
            },
          ],
        },
      ],
      withdrawStates: [
        { id: "0", name: "Requested", text: "Requested" },
        { id: "1", name: "Done", text: "Done" },
      ],
    },
    getOngoingPayment: undefined,
    getVouchers: {},
    getVerifyThreshold: { result: true, minAmount: "100" },
    convertSwashAmount: 0.5,
    withdrawByCrypto: undefined,
    getGiftCardInfo: {
      countries: [{ code: "US", name: "Synthetic country" }],
      priceList: [
        { dollar: "10", swash: "200" },
        { dollar: "25", swash: "500" },
      ],
    },
    getGiftCardProducts: [
      {
        id: "card-1",
        name: "Synthetic card",
        category: "synthetic",
        imagePath: "/images/misc/top-gift-cards.webp",
        priceList: [],
        countryList: ["US"],
        currencyList: ["USD"],
      },
    ],
    withdrawByGiftCard: "https://gift.example.test/redeem",
    withdrawByVoucher: "https://gift.example.test/voucher",
    getHistory: { data: [], total: 0 },
    getReferralReward: { reward: "0" },
    donate: undefined,
  },
  message: { getGreaterThan: [] },
  preferences: {
    get: (key: string) =>
      key === "ads"
        ? { status: { ...adsStatus }, filters: { urls: [...adsFilters] } }
        : key === "new_tab"
          ? {
              background: "#123456",
              datetime: { show: false },
              search_engine: undefined,
              sites: {
                0: {
                  title: "Synthetic site",
                  url: "https://site.example.test/",
                  logo: "/images/misc/top-gift-cards.webp",
                },
              },
            }
          : 120000,
    set: undefined,
    getFavoriteCharities: [],
    addCharityToFavorite: undefined,
    removeCharityToFavorite: undefined,
    setAdsStatus: (status: typeof adsStatus) => {
      adsStatus = { ...status };
    },
    addAdsFilter: (url: string) => {
      adsFilters.push(url);
    },
    removeAdsFilter: (url: string) => {
      adsFilters.splice(adsFilters.indexOf(url), 1);
    },
    addNewTabSite: undefined,
    removeNewTabSite: undefined,
  },
  user: {
    getEncryptedData: undefined,
    // Login makes the app ready, as in user.service.ts.
    login: () => {
      coordinator.stage = "ready";
    },
    verify: { request_id: "synthetic-request" },
    resetVerify: { request_id: "synthetic-request-2" },
    updateVerifiedInfo: undefined,
    resetPassword: undefined,
    getAccountDetails: {
      email: "person@example.test",
      phone: "",
      user_id: "synthetic-user",
      wallet: SYNTHETIC_WALLET,
      is_verified: false,
      is_active: true,
      last_activity: 0,
    },
    getMergeHistory: [],
    getAvailableDonations: [],
    getOngoingDonations: [],
    addOngoingDonation: (charityId: string, portion: number) => ({
      id: "synthetic-ongoing",
      charity_id: charityId,
      portion,
    }),
    removeOngoingDonation: undefined,
    getReferralLinks: [],
    addReferralLink: (
      title: string,
      referralShare: number,
      isDefault: boolean,
    ) => ({
      id: "synthetic-new-link",
      title,
      referral_share: referralShare,
      registrations: 0,
      code: "SYNNEW",
      is_default: isDefault,
    }),
    setDefaultReferralLink: undefined,
    getReferralSummary: {},
    getAvailableAdditionalInfo: {
      birth: { min: 1990, max: 1992 },
      gender: [{ value: "g1", display: "Synthetic gender" }],
      marital: [{ value: "m1", display: "Synthetic marital" }],
      household: [{ value: "h1", display: "Synthetic household" }],
      employment: [{ value: "e1", display: "Synthetic employment" }],
      industry: [{ value: "i1", display: "Synthetic industry" }],
      income: [{ value: "n1", display: "Synthetic income" }],
    },
    getAdditionalInfo: {},
    updateAdditionalInfo: undefined,
    register: undefined,
    getMigrationStatus: {
      migratable: true,
      mergeable: false,
      email: "person@example.test",
    },
    migrate: undefined,
    merge: undefined,
  },
  wallet: { get: `0x${"1".repeat(64)}`, assign: undefined },
};

function unexpected(name: string): never {
  const message = `Unexpected helper call: ${name}`;
  // Logged so the harness fails the test even when the UI swallows it.
  console.error(message);
  throw new Error(message);
}

function recorded(obj: string) {
  const known = responses[obj];
  return new Proxy(
    {},
    {
      get:
        (_, func: string) =>
        async (...params: unknown[]) => {
          const name = `${obj}.${func}`;
          const state = window as TestWindow;
          const respond = state.__uiRespond ?? {};
          const keyed = `${name}:${String(params[0])}`;
          if (!(func in known) && !(name in respond) && !(keyed in respond))
            unexpected(name);
          (state.__uiHelperCalls ??= []).push({ name, params });
          if (state.__uiHold?.some((held) => held === name || held === keyed))
            await new Promise<void>((release) => {
              // One release lets every held call go on.
              const previous = state.__uiRelease;
              state.__uiRelease = () => {
                previous?.();
                release();
              };
            });
          if (state.__uiReject?.includes(name))
            throw new Error(`Synthetic ${func} error`);
          const value =
            keyed in respond
              ? respond[keyed]
              : name in respond
                ? respond[name]
                : known[func];
          return typeof value === "function" ? value(...params) : value;
        },
    },
  );
}

export function helper(name: string) {
  const restore = async (backup: string) => {
    const state = window as TestWindow;
    (state.__uiCalls ??= []).push(backup);
    if (state.__uiRejectRestore) throw new Error("Synthetic restore error");
  };
  const updatePrivacy = async (
    action: string,
    list: string[],
    value: string,
  ) => {
    const state = window as TestWindow;
    (state.__uiPrivacyCalls ??= []).push(`${action}:${value}`);
    if (state.__uiRejectPrivacy) throw new Error("Synthetic privacy error");
    if (action.startsWith("add")) list.push(value);
    else list.splice(list.indexOf(value), 1);
  };
  if (name === "restore")
    return { fromBackup: restore, withPrivateKey: restore };
  if (name === "privacy")
    return {
      get: async () => [...masks],
      getFilters: async () => [...filters],
      addMask: async (value: string) => updatePrivacy("addMask", masks, value),
      removeMask: async (value: string) =>
        updatePrivacy("removeMask", masks, value),
      addFilter: async (value: string) =>
        updatePrivacy("addFilter", filters, value),
      removeFilter: async (value: string) =>
        updatePrivacy("removeFilter", filters, value),
    };
  if (name in responses) return recorded(name);
  throw new Error(`Unexpected helper: ${name}`);
}

export function sendMessage() {
  throw new Error("Unexpected extension message in UI test");
}
