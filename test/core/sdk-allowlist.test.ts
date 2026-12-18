import { describe, expect, it } from "vitest";

import { hasAllowedMethod, isSdkCallAllowed } from "@/core/events/sdk-calls";
import { HelperMessage } from "@/types/app.type";

// The SDK allowlist decides what a swashapp.io page may call through the
// relay and the background router. sdk-relay.test.ts and trust.test.ts cover
// the senders; this covers the list itself.

const message = (obj: string, func: string, ...params: unknown[]) =>
  ({ obj, func, params }) as HelperMessage;

describe("SDK allowlist", () => {
  it.each<[string, string, string?]>([
    ["cache", "get", "location"],
    ["cache", "getData", "location"],
    ["coordinator", "get", "isActive"],
    ["earn", "getEarnHistory"],
    ["earn", "getOffers"],
    ["earn", "getOfferUrl"],
    ["earn", "getOfferWallUrl"],
    ["page", "sdk", "getVersion"],
    ["page", "sdk", "openPopupPage"],
    ["page", "sdk", "openProfilePage"],
    ["user", "getAccountDetails"],
    ["user", "getAdditionalInfo"],
  ])("allows %s.%s(%s)", (obj, func, param) => {
    expect(isSdkCallAllowed(message(obj, func, param))).toBe(true);
  });

  it.each([
    ["wallet", "get"],
    ["restore", "withPrivateKey"],
    ["privacy", "removeFilter"],
    ["coordinator", "set"],
    ["payment", "withdrawByCrypto"],
    ["user", "login"],
    ["cache", "setSession"],
  ])("refuses %s.%s", (obj, func) => {
    expect(isSdkCallAllowed(message(obj, func))).toBe(false);
  });

  it("allows only the listed parameters of a listed method", () => {
    expect(isSdkCallAllowed(message("coordinator", "get", "stage"))).toBe(
      false,
    );
    expect(isSdkCallAllowed(message("coordinator", "get"))).toBe(false);
    expect(isSdkCallAllowed(message("cache", "get", "session"))).toBe(false);
    expect(isSdkCallAllowed(message("cache", "getData", "wallet"))).toBe(false);
    expect(isSdkCallAllowed(message("page", "sdk", "openDashboard"))).toBe(
      false,
    );
    expect(isSdkCallAllowed(message("page", "sdk", ["getVersion"]))).toBe(
      false,
    );
    expect(isSdkCallAllowed(message("page", "ajax", "getVersion"))).toBe(false);
  });

  it.each(["constructor", "__proto__", "toString", "hasOwnProperty"])(
    "refuses the inherited key %s as a helper or method name",
    (key) => {
      expect(isSdkCallAllowed(message(key, "get", "location"))).toBe(false);
      expect(isSdkCallAllowed(message("user", key))).toBe(false);
      expect(isSdkCallAllowed(message("earn", key))).toBe(false);
    },
  );

  it("matches helper and method names exactly", () => {
    expect(isSdkCallAllowed(message("User", "getAccountDetails"))).toBe(false);
    expect(isSdkCallAllowed(message("user", "getaccountdetails"))).toBe(false);
    expect(isSdkCallAllowed(message("user ", "getAccountDetails"))).toBe(false);
    expect(isSdkCallAllowed(message("page", "sdk", "GetVersion"))).toBe(false);
  });
});

describe("allowlist lookup", () => {
  const allowlist = { user: new Set(["get"]) };

  it("finds only own helper names and listed methods", () => {
    expect(hasAllowedMethod(allowlist, "user", "get")).toBe(true);
    expect(hasAllowedMethod(allowlist, "user", "set")).toBe(false);
    expect(hasAllowedMethod(allowlist, "missing", "get")).toBe(false);
    expect(hasAllowedMethod(allowlist, "__proto__", "get")).toBe(false);
    expect(hasAllowedMethod(allowlist, "constructor", "get")).toBe(false);
  });
});
