import { OtherHandler } from "@/enums/handler.enum";
import { HelperMessage } from "@/types/app.type";

// The calls a swashapp.io page may make through the Swash SDK. The background
// router and the SDK content-script relay both check them, so this module
// must stay free of background code.

export type Allowlist = Record<string, ReadonlySet<string>>;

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

export function hasAllowedMethod(
  allowlist: Allowlist,
  obj: string,
  func: string,
): boolean {
  if (!Object.prototype.hasOwnProperty.call(allowlist, obj)) return false;
  return allowlist[obj].has(func);
}

export function isSdkCallAllowed(message: HelperMessage): boolean {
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
