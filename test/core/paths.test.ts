import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import {
  ADS_GATEWAY,
  API_GATEWAY,
  DASHBOARD_PATHS,
  EARN_WEBSITE,
  INTERNAL_PATHS,
  MOBILE_DOWNLOAD_LINK,
  STREAM_GATEWAY,
  SUPPORT_URLS,
  SUPPORT_WEBSITE,
  WEBSITE,
  WEBSITE_URLs,
} from "@/paths";

import { runtime } from "../fakes/browser";

const root = resolve(__dirname, "../..");

// The popup, new tab, background and installed extensions open these routes,
// so a rename must keep the old path working (AGENTS.md).
describe("dashboard routes", () => {
  it("keep every route path", () => {
    expect(DASHBOARD_PATHS).toEqual({
      dashboard: "/",
      data: "/data",
      donation: "/donation",
      earnFromAds: "/earn-from-ads",
      earnings: "/earnings",
      earnMore: "/earn-more",
      help: "/help",
      history: "/history",
      inviteFriends: "/invite-friends",
      onboarding: "/onboarding",
      profile: "/profile",
      settings: "/settings",
      upgrade: "/upgrade-to-v3",
    });
  });

  it("keep every extension page path", () => {
    expect(INTERNAL_PATHS).toEqual({
      dashboard: "ui/dashboard.html",
      data: "ui/dashboard.html#/data",
      donation: "ui/dashboard.html#/donation",
      earnFromAds: "ui/dashboard.html#/earn-from-ads",
      earnings: "ui/dashboard.html#/earnings",
      earnMore: "ui/dashboard.html#/earn-more",
      help: "ui/dashboard.html#/help",
      history: "ui/dashboard.html#/history",
      inviteFriends: "ui/dashboard.html#/invite-friends",
      onboarding: "ui/dashboard.html#/onboarding",
      profile: "ui/dashboard.html#/profile",
      settings: "ui/dashboard.html#/settings",
      upgrade: "ui/dashboard.html#/upgrade-to-v3",
      newTab: "ui/new-tab.html",
      popup: "ui/popup.html",
    });
  });

  it.each(Object.entries(INTERNAL_PATHS))(
    "builds the %s page address inside the extension",
    (_name, path) => {
      const url = new URL(runtime.getURL(path));
      expect(url.protocol).toBe("chrome-extension:");
      expect(url.pathname).toMatch(/^\/ui\/[a-z-]+\.html$/);
    },
  );

  it.each(["dashboard", "newTab", "popup"] as const)(
    "has a page source for the %s entry",
    (name) => {
      const page = INTERNAL_PATHS[name].split("#")[0];
      // Vite builds from src, so ui/x.html comes from src/ui/x.html.
      expect(existsSync(resolve(root, "src", page))).toBe(true);
    },
  );

  it("opens the toolbar popup from the popup route", () => {
    const manifest = JSON.parse(
      readFileSync(resolve(root, "manifest/base.json"), "utf8"),
    );
    expect(manifest.action.default_popup).toBe(INTERNAL_PATHS.popup);
  });
});

describe("service and website addresses", () => {
  const endpoints = {
    WEBSITE,
    EARN_WEBSITE,
    SUPPORT_WEBSITE,
    API_GATEWAY,
    ADS_GATEWAY,
    STREAM_GATEWAY,
  };

  it.each(Object.entries(endpoints))(
    "serves %s over https from a swashapp.io host",
    (_name, address) => {
      const url = new URL(address);
      expect(url.protocol).toBe("https:");
      expect(
        url.hostname === "swashapp.io" || /\.swashapp\.io$/.test(url.hostname),
      ).toBe(true);
    },
  );

  it("links the mobile app to its Play Store page over https", () => {
    const url = new URL(MOBILE_DOWNLOAD_LINK);
    expect(url.protocol).toBe("https:");
    expect(url.hostname).toBe("play.google.com");
    expect(url.searchParams.get("id")).toBe("io.swashapp.mobile");
  });

  it("builds website page links on the website without a double slash", () => {
    const site = WEBSITE.replace(/\/$/, "");
    const pages: Record<string, string> = {
      contact: "/contact",
      download: "/download",
      ecosystem: "/ecosystem",
      faq: "/faq",
      invite: "/invite-friends",
      media: "/media",
      newsletter: "/newsletter",
      privacy: "/privacy-policy",
      request: "/request",
      terms: "/terms-use",
      v3_upgrade_blog: "/blog/swash-v3-everything-you-need-to-know/",
    };
    expect(WEBSITE_URLs.home).toBe(`${site}/`);
    for (const [key, path] of Object.entries(pages)) {
      expect(WEBSITE_URLs[key as keyof typeof WEBSITE_URLs]).toBe(
        `${site}${path}`,
      );
    }
  });

  it("points the ad view and human check at the website", () => {
    expect(WEBSITE_URLs.adview.startsWith(WEBSITE)).toBe(true);
    expect(WEBSITE_URLs.adview.endsWith("/user/ads/view")).toBe(true);
    expect(WEBSITE_URLs.recaptcha.startsWith(WEBSITE)).toBe(true);
    expect(WEBSITE_URLs.recaptcha.endsWith("/user/human-check")).toBe(true);
  });

  it("lists only website links that parse as https addresses", () => {
    expect(Object.keys(WEBSITE_URLs).sort()).toEqual(
      [
        "home",
        "contact",
        "download",
        "ecosystem",
        "faq",
        "invite",
        "media",
        "newsletter",
        "privacy",
        "request",
        "terms",
        "adview",
        "recaptcha",
        "v3_upgrade_blog",
      ].sort(),
    );
    for (const address of Object.values(WEBSITE_URLs))
      expect(new URL(address).protocol).toBe("https:");
  });

  it("keeps every help-centre link under the help centre", () => {
    expect(Object.keys(SUPPORT_URLS).sort()).toEqual(
      [
        "home",
        "submitTicket",
        "account",
        "advertise",
        "dataForGood",
        "ecosystem",
        "earnMore",
        "general",
        "other",
        "privacy",
        "withdrawalHelp",
        "revenueSharing",
        "monthlyReferral",
        "limitedReferral",
      ].sort(),
    );
    for (const address of Object.values(SUPPORT_URLS)) {
      expect(address.startsWith(`${SUPPORT_WEBSITE}/`)).toBe(true);
      const url = new URL(address);
      expect(url.protocol).toBe("https:");
      expect(url.pathname).not.toContain("//");
    }
  });
});
