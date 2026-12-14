import { Runtime, runtime } from "webextension-polyfill";

import { getHelpers } from "@/core/runtime";
import { ModuleHandler, OtherHandler } from "@/enums/handler.enum";
import { Any } from "@/types/any.type";
import { HelperMessage, Helpers } from "@/types/app.type";
import { Logger } from "@/utils/log.util";

const logger = new Logger("MessageEvents");

type Allowlist = Record<string, ReadonlySet<string>>;

const EXTENSION_ALLOWLIST: Allowlist = {
  ads: new Set(["getAdSlot"]),
  backup: new Set(["download", "uploadToCloud"]),
  cache: new Set(["get", "getData", "setDeviceKey", "setTempEmail"]),
  cloud: new Set(["downloadFile", "listFiles"]),
  coordinator: new Set(["get", "isReady", "openPendingFlow", "set"]),
  earn: new Set([
    "getEarnHistory",
    "getHistory",
    "getOffers",
    "getOfferUrl",
    "getOfferWallUrl",
  ]),
  image: new Set(["getImageForDisplay"]),
  message: new Set(["getGreaterThan", "remove"]),
  payment: new Set([
    "convertSwashAmount",
    "donate",
    "getBalance",
    "getGiftCardInfo",
    "getGiftCardProducts",
    "getHistory",
    "getOngoingPayment",
    "getReferralReward",
    "getVerifyThreshold",
    "getVouchers",
    "getWithdrawInfo",
    "withdrawByCrypto",
    "withdrawByGiftCard",
    "withdrawByVoucher",
  ]),
  preferences: new Set([
    "addAdsFilter",
    "addCharityToFavorite",
    "addNewTabSite",
    "get",
    "getFavoriteCharities",
    "pauseAd",
    "removeAdsFilter",
    "removeCharityToFavorite",
    "removeNewTabSite",
    "set",
    "setAdsStatus",
    "setNewTabBackground",
    "setNewTabDatetime",
    "setNewTabSearchEngine",
  ]),
  privacy: new Set([
    "addFilter",
    "addMask",
    "get",
    "getFilters",
    "removeFilter",
    "removeMask",
  ]),
  restore: new Set(["fromBackup", "withPrivateKey"]),
  user: new Set([
    "addOngoingDonation",
    "addReferralLink",
    "getAccountDetails",
    "getAdditionalInfo",
    "getAvailableAdditionalInfo",
    "getAvailableDonations",
    "getEncryptedData",
    "getMergeHistory",
    "getMigrationStatus",
    "getOngoingDonations",
    "getReferralLinks",
    "getReferralSummary",
    "login",
    "merge",
    "migrate",
    "register",
    "removeOngoingDonation",
    "resetPassword",
    "resetVerify",
    "resetWallet",
    "setDefaultReferralLink",
    "updateAdditionalInfo",
    "updateVerifiedInfo",
    "verify",
  ]),
  wallet: new Set(["assign", "get", "getAddress"]),
};

const CONTENT_ALLOWLIST: Allowlist = {
  data: new Set(["collect"]),
  page: new Set([ModuleHandler.ADS, ModuleHandler.AJAX, ModuleHandler.CONTENT]),
  preferences: new Set(["addAdsFilter", "pauseAd"]),
};

const CONTENT_PAGE_METHODS: Record<string, ReadonlySet<string>> = {
  [ModuleHandler.ADS]: new Set(["getModules", "getAdSlot"]),
  [ModuleHandler.AJAX]: new Set(["getModules", "record"]),
  [ModuleHandler.CONTENT]: new Set(["getModules"]),
};

const SDK_ALLOWLIST: Allowlist = {
  cache: new Set(["get", "getData"]),
  coordinator: new Set(["get"]),
  earn: new Set([
    "getEarnHistory",
    "getOffers",
    "getOfferUrl",
    "getOfferWallUrl",
  ]),
  page: new Set([OtherHandler.SDK]),
  user: new Set(["getAccountDetails", "getAdditionalInfo"]),
};

const SDK_PAGE_METHODS = new Set([
  "getVersion",
  "openPopupPage",
  "openProfilePage",
]);

export function isSwashOrigin(urlOrOrigin?: string): boolean {
  if (!urlOrOrigin) return false;
  try {
    const { protocol, hostname } = new URL(urlOrOrigin);
    return (
      protocol === "https:" &&
      (hostname === "swashapp.io" || hostname.endsWith(".swashapp.io"))
    );
  } catch {
    return false;
  }
}

type SenderKind = "extension" | "swash-content" | "content" | "unauthorized";

function classifySender(sender: Runtime.MessageSender): SenderKind {
  if (sender.id && sender.id !== runtime.id) {
    return "unauthorized";
  }

  const extensionOrigin = runtime.getURL("");
  if (sender.url?.startsWith(extensionOrigin)) {
    return "extension";
  }

  const senderUrl = sender.url ?? sender.tab?.url;
  if (sender.tab || senderUrl) {
    return isSwashOrigin(senderUrl) ? "swash-content" : "content";
  }

  return "unauthorized";
}

function isValidMessage(value: unknown): value is HelperMessage {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<HelperMessage>;
  return (
    typeof candidate.obj === "string" &&
    typeof candidate.func === "string" &&
    Array.isArray(candidate.params)
  );
}

function hasAllowedMethod(
  allowlist: Allowlist,
  obj: string,
  func: string,
): boolean {
  if (!Object.prototype.hasOwnProperty.call(allowlist, obj)) return false;
  return allowlist[obj].has(func);
}

function isContentCallAllowed(message: HelperMessage): boolean {
  if (!hasAllowedMethod(CONTENT_ALLOWLIST, message.obj, message.func)) {
    return false;
  }
  if (message.obj === "page") {
    const subMethod = message.params[0];
    return (
      typeof subMethod === "string" &&
      hasAllowedMethod(CONTENT_PAGE_METHODS, message.func, subMethod)
    );
  }
  return true;
}

function isSdkCallAllowed(message: HelperMessage): boolean {
  if (!hasAllowedMethod(SDK_ALLOWLIST, message.obj, message.func)) {
    return false;
  }
  if (message.obj === "coordinator" && message.func === "get") {
    return message.params[0] === "isActive";
  }
  if (message.obj === "cache") {
    return message.params[0] === "location";
  }
  if (message.obj === "page" && message.func === OtherHandler.SDK) {
    return (
      typeof message.params[0] === "string" &&
      SDK_PAGE_METHODS.has(message.params[0])
    );
  }
  return true;
}

function isMessageAllowed(
  senderKind: SenderKind,
  message: HelperMessage,
): boolean {
  switch (senderKind) {
    case "extension":
      return hasAllowedMethod(EXTENSION_ALLOWLIST, message.obj, message.func);
    case "swash-content":
      return isContentCallAllowed(message) || isSdkCallAllowed(message);
    case "content":
      return isContentCallAllowed(message);
    default:
      return false;
  }
}

async function handleMessage(
  rawMessage: unknown,
  sender: Runtime.MessageSender,
): Promise<unknown> {
  if (!isValidMessage(rawMessage)) {
    logger.warn("Rejected malformed runtime message");
    throw new Error("Invalid message format");
  }

  const senderKind = classifySender(sender);
  if (!isMessageAllowed(senderKind, rawMessage)) {
    logger.warn(
      `Rejected unauthorized message ${rawMessage.obj}.${rawMessage.func} from ${senderKind}`,
    );
    throw new Error("Unauthorized message");
  }

  const helpers = await getHelpers();
  const target = (helpers as unknown as Record<string, Record<string, Any>>)[
    rawMessage.obj
  ];
  const fn = target?.[rawMessage.func];
  if (typeof fn !== "function") {
    throw new Error(`Unknown handler: ${rawMessage.obj}.${rawMessage.func}`);
  }

  logger.debug("Dispatching message", {
    senderKind,
    obj: rawMessage.obj,
    func: rawMessage.func,
  });

  return (fn as (...args: Any[]) => unknown).apply(
    target as Helpers[keyof Helpers],
    rawMessage.params,
  );
}

export function registerMessageEvents(): void {
  if (!runtime.onMessage.hasListener(handleMessage)) {
    runtime.onMessage.addListener(handleMessage);
  }
}
