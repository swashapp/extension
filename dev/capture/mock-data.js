// Runs inside the dashboard page before its scripts (Playwright serialises
// this function, so it must not use anything from outside its body). It
// answers the dashboard's helper messages ({ obj, func, params }) with
// fictional data, so no request reaches the background or a Swash service.
// Every name, address, code and amount here is made up.
export default function installMockData({
  theme = "light",
  ongoing = false,
  ads = false,
}) {
  if (location.protocol !== "chrome-extension:") return;
  try {
    localStorage.setItem("theme", theme);
    localStorage.setItem("charityLayout", "grid");
  } catch {
    // Storage can be unavailable; the page then uses its defaults.
  }

  const svg = (s) => "data:image/svg+xml;utf8," + encodeURIComponent(s);
  const banner = ([a, b, c]) =>
    svg(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 800 400">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
<rect width="800" height="400" fill="url(#g)"/>
<circle cx="640" cy="90" r="120" fill="${c}" opacity="0.35"/>
<path d="M0 300 C160 240 300 330 460 280 S700 220 800 260 V400 H0Z" fill="${c}" opacity="0.45"/>
<path d="M0 340 C200 300 360 380 560 330 S760 300 800 320 V400 H0Z" fill="#ffffff" opacity="0.18"/>
</svg>`);
  const logo = (bg, text) =>
    svg(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
<rect width="160" height="160" fill="${bg}"/>
<text x="80" y="96" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="52" font-weight="700" fill="#ffffff">${text}</text>
</svg>`);

  const charity = (id, name, category, place, colors, initials, about) => ({
    id,
    name,
    category,
    location: place,
    banner: banner(colors),
    logo: logo(colors[3], initials),
    website: `https://example.org/${id}`,
    wallet: "0x" + "0".repeat(40),
    description: about,
    mission: about,
    program: "Community programmes",
    result: "Ongoing",
  });

  const charities = [
    charity(
      "riverlight",
      "Riverlight Water Trust",
      "Clean water",
      "Nairobi, Kenya",
      ["#7cc6e8", "#3b6fb6", "#1f4e8c", "#2a64a8"],
      "RW",
      "Builds and repairs village wells so families have safe drinking water close to home.",
    ),
    charity(
      "openshelf",
      "Open Shelf Library Fund",
      "Education",
      "Porto, Portugal",
      ["#f6c98b", "#e07a5f", "#b5523b", "#c8553d"],
      "OS",
      "Stocks free community libraries and runs weekend reading clubs for children.",
    ),
    charity(
      "greenbelt",
      "Greenbelt Seedbank",
      "Environment",
      "Manitoba, Canada",
      ["#b9e3a8", "#4f9d69", "#2f6b45", "#3a7d52"],
      "GS",
      "Saves native seeds and helps farmers restore prairie land after drought.",
    ),
    charity(
      "harbourpaws",
      "Harbour Paws Rescue",
      "Animal welfare",
      "Wellington, New Zealand",
      ["#f3d9e9", "#b784c9", "#7d4e9e", "#8e5bb0"],
      "HP",
      "Rescues stray dogs and cats, gives them vet care, and finds them new homes.",
    ),
    charity(
      "lantern",
      "Lantern Health Collective",
      "Health",
      "Pune, India",
      ["#ffe8a3", "#f2a541", "#c4781c", "#d98a1f"],
      "LH",
      "Runs mobile clinics that bring basic check-ups to remote villages.",
    ),
    charity(
      "northwind",
      "Northwind Reef Alliance",
      "Oceans",
      "Cairns, Australia",
      ["#a8e6e2", "#2a9d8f", "#1d6f66", "#23867a"],
      "NR",
      "Trains volunteer divers to monitor and replant damaged coral reefs.",
    ),
  ];

  const wallet = "0x7a3fc91e0b5d24a6e8c1f09b3d7e52a4c6b18d90";
  const account = {
    user_id: "demo-user-0001",
    wallet,
    email: "alex.demo@example.com",
    phone: "",
    is_verified: true,
    is_active: true,
    is_blocked: false,
    last_activity: Date.now() - 3600000,
  };
  const referral = {
    id: "ref-1",
    title: "My link",
    code: "ALEXDEMO",
    referral_share: 50,
    registrations: 14,
    is_default: true,
  };
  const token = logo("#7b61ff", "S");
  const network = logo("#8247e5", "P");

  const data = {
    // The keep-alive ping every page sends; it expects no answer.
    caffeine: { "": () => undefined },
    coordinator: {
      get: (key) => ({ stage: "ready", isActive: true })[key],
      isReady: () => true,
      set: () => true,
      openPendingFlow: () => undefined,
    },
    cache: {
      getData: (key) =>
        ({
          location: {
            city: "Lisbon",
            country_name: "Portugal",
            country_code: "PT",
          },
          account,
        })[key],
      get: () => undefined,
    },
    wallet: { getAddress: () => wallet },
    user: {
      getAccountDetails: () => account,
      getAdditionalInfo: () => ({
        birth: "1990",
        gender: "x",
        marital: "x",
        household: "x",
        employment: "x",
        income: "x",
        industry: "x",
      }),
      getAvailableDonations: () => charities,
      getOngoingDonations: () =>
        ongoing ? [{ id: "don-1", charity_id: "riverlight", portion: 25 }] : [],
      getReferralLinks: () => [referral],
      getReferralSummary: () => ({ registrations: 14, default_link: referral }),
    },
    preferences: {
      getFavoriteCharities: () => ["openshelf"],
      get: (key) => ({ ads: { status: {}, filters: [] }, delay: 300000 })[key],
    },
    payment: {
      getBalance: () => ({ balance: 1284.52, balanceInUSD: 6.42 }),
      getReferralReward: () => ({ reward: "86.40", rewardInUSD: "0.43" }),
      getWithdrawInfo: () => ({
        networks: [
          {
            id: "137",
            name: "Polygon",
            icon: network,
            explorer: "https://example.org/tx/",
            paymentContract: "0x0",
            tokens: [
              {
                id: "swash",
                min: 100,
                fee: 2,
                name: "SWASH",
                decimals: 18,
                address: "0x0",
                native: false,
                icon: token,
                path: [],
                feePath: [],
              },
            ],
          },
        ],
        withdrawStates: [
          { id: "0", name: "Requested", text: "Requested" },
          { id: "1", name: "Processing", text: "Processing" },
          { id: "2", name: "Done", text: "Done" },
        ],
      }),
      getVerifyThreshold: () => ({
        result: true,
        minAmount: "10",
        availableAmount: "1284.52",
      }),
      getOngoingPayment: () => undefined,
      getVouchers: () => ({}),
    },
    // With `ads`, every slot gets a zone; capture.js answers its frame with
    // a local sample creative.
    ads: {
      getAdSlot: (w, h) => (ads ? { uuid: `sample-${w}x${h}` } : {}),
    },
    message: { getGreaterThan: () => [] },
    privacy: { get: () => [], getFilters: () => [] },
  };

  // Records each helper call; "(no mock)" marks calls answered with nothing.
  window.__captureCalls = [];
  const answer = (msg) => {
    const fn = msg && data[msg.obj] && data[msg.obj][msg.func];
    window.__captureCalls.push(
      `${msg?.obj}.${msg?.func}${fn ? "" : " (no mock)"}`,
    );
    return fn ? fn(...(msg.params || [])) : undefined;
  };

  const send = (...args) => {
    const callback =
      typeof args[args.length - 1] === "function" ? args.pop() : null;
    const msg = args.find((a) => a && typeof a === "object" && "obj" in a);
    let result;
    try {
      result = answer(msg);
    } catch {
      result = undefined;
    }
    // Copy the answer, as real extension messaging does.
    const copy =
      result === undefined ? undefined : JSON.parse(JSON.stringify(result));
    if (callback) setTimeout(() => callback(copy), 5);
    return new Promise((resolve) => setTimeout(() => resolve(copy), 5));
  };

  const runtime = globalThis.chrome?.runtime;
  if (runtime) {
    try {
      runtime.sendMessage = send;
    } catch {
      // Fall through to defineProperty.
    }
    if (runtime.sendMessage !== send)
      Object.defineProperty(runtime, "sendMessage", {
        value: send,
        configurable: true,
        writable: true,
      });
  }
  window.__captureMocked = runtime?.sendMessage === send;
}
