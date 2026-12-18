import { describe, expect, it, vi } from "vitest";

import { getAge, isTimeAfter } from "@/utils/date.util";
import {
  formatFigure,
  formatSentences,
  purgeNumber,
  purgeString,
} from "@/utils/string.util";
import {
  matchPatternToSiteUrl,
  siteUrlTransformer,
  swashResponseTransformer,
} from "@/utils/transformer.util";
import {
  isValidEmail,
  isValidPhoneNumber,
  isValidURL,
  isValidWallet,
} from "@/utils/validator.util";

describe("input validators", () => {
  it("accepts only a complete hexadecimal wallet address", () => {
    expect(isValidWallet(`0x${"a".repeat(40)}`)).toBe(true);
    expect(isValidWallet(`0x${"A".repeat(40)}`)).toBe(true);
    expect(isValidWallet(`0x${"a".repeat(39)}`)).toBe(false);
    expect(isValidWallet(`0x${"a".repeat(41)}`)).toBe(false);
    expect(isValidWallet(`0x${"g".repeat(40)}`)).toBe(false);
    expect(isValidWallet(` 0x${"a".repeat(40)}`)).toBe(false);
  });

  it("accepts email addresses and rejects malformed ones", () => {
    expect(isValidEmail("person@example.test")).toBe(true);
    expect(isValidEmail("first.last@sub.example.test")).toBe(true);
    expect(isValidEmail("person@example")).toBe(false);
    expect(isValidEmail("person.example.test")).toBe(false);
    expect(isValidEmail("person@@example.test")).toBe(false);
  });

  it("accepts site addresses and rejects other text", () => {
    for (const site of [
      "example.test",
      "https://example.test",
      "http://sub.example.test:8080/path",
      "localhost",
    ])
      expect(isValidURL(site), site).toBe(true);
    for (const text of ["not a site", "example", "javascript:alert(1)", ""])
      expect(isValidURL(text), text).toBe(false);
  });

  it("accepts phone numbers of 10 to 15 digits", () => {
    expect(isValidPhoneNumber("15550001234")).toBe(true);
    expect(isValidPhoneNumber("+15550001234")).toBe(true);
    expect(isValidPhoneNumber("555000123")).toBe(false);
    expect(isValidPhoneNumber("1555000123456789")).toBe(false);
    expect(isValidPhoneNumber("+1 555 000 1234")).toBe(false);
  });
});

describe("figure formatting", () => {
  it("cuts decimals without rounding", () => {
    expect(purgeNumber("1.23456")).toBe("1.2345");
    expect(purgeNumber("1.99999", 2)).toBe("1.99");
    expect(purgeNumber("12.5", 0)).toBe("12");
    expect(purgeNumber("42")).toBe("42");
  });

  it("groups thousands and keeps decimals", () => {
    expect(formatFigure(1284.52)).toBe("1,284.52");
    expect(formatFigure("1234567")).toBe("1,234,567");
    expect(formatFigure(-1000)).toBe("-1,000");
    expect(formatFigure("0.12345")).toBe("0.12345");
    expect(formatFigure("NaN")).toBe("NaN");
    expect(formatFigure("Loading...")).toBe("Loading...");
  });

  it("shortens only long text around an ellipsis", () => {
    expect(purgeString("short")).toBe("short");
    const address = `0x${"1".repeat(19)}${"2".repeat(19)}`;
    expect(purgeString(address)).toBe(
      `${address.slice(0, 10)}...${address.slice(-10)}`,
    );
  });

  it("capitalizes each sentence", () => {
    expect(formatSentences("first one. second one! third")).toBe(
      "First one. Second one! Third",
    );
  });
});

describe("site address transforms", () => {
  it("turns a typed site into a full URL", () => {
    expect(siteUrlTransformer("example.test")).toBe("https://example.test/");
    expect(siteUrlTransformer("http://example.test/a")).toBe(
      "http://example.test/a",
    );
    expect(siteUrlTransformer("not a site")).toBe("not a site");
  });

  // The excluded-sites list stores `*://<host>/*` from this URL, so a wrong
  // host leaves the site collected.
  it("turns a site whose name starts with http into a full URL", () => {
    expect(siteUrlTransformer("httpbin.example")).toBe(
      "https://httpbin.example/",
    );
  });

  it("keeps the host of a site typed with an upper-case scheme", () => {
    expect(new URL(siteUrlTransformer("HTTPS://example.test")).host).toBe(
      "example.test",
    );
  });

  it("turns a stored match pattern back into a site URL", () => {
    expect(matchPatternToSiteUrl("*://example.test/*")).toBe(
      "https://example.test/",
    );
  });
});

describe("service response transform", () => {
  const response = (body: unknown) =>
    new Response(JSON.stringify(body), {
      headers: { "content-type": "application/json" },
    });

  it("returns the data of a successful response", async () => {
    await expect(
      swashResponseTransformer(response({ status: "success", data: [1] })),
    ).resolves.toEqual([1]);
  });

  it("throws the message and first reason of an error response", async () => {
    await expect(
      swashResponseTransformer(
        response({
          status: "error",
          message: "Synthetic failure",
          reasons: ["First reason", "Second reason"],
        }),
      ),
    ).rejects.toThrow("synthetic failure\nfirst reason");
  });

  it("rejects a response of unknown status", async () => {
    await expect(
      swashResponseTransformer(response({ status: "other" })),
    ).rejects.toThrow("response type is not supported");
  });
});

describe("dates", () => {
  it("compares with the current time and counts age in years", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2030-06-01T00:00:00Z"));
    expect(isTimeAfter(new Date("2030-05-31T00:00:00Z"))).toBe(true);
    expect(isTimeAfter(new Date("2030-06-02T00:00:00Z"))).toBe(false);
    expect(getAge(2000)).toBe(30);
  });
});
