import { describe, expect, it } from "vitest";

import { json, route } from "../fakes/network";

import { fakeSwashApi, install } from "./helpers";

async function helpers() {
  fakeSwashApi();
  await install();
  return (await import("@/core/runtime")).getHelpers();
}

describe("service failures", () => {
  it("stores an account ban and clears it after the refused call succeeds", async () => {
    const app = await helpers();
    const account = app.cache.getData("account");
    await app.cache.setData("account", account, { ttl: -1 });
    route("/account/details", () =>
      json({ status: "error", message: "account is banned" }, 403),
    );
    await expect(app.user.getAccountDetails()).rejects.toThrow(
      "account is banned",
    );
    expect(app.cache.getData("ban")).toMatchObject({
      kind: "account",
      path: "/user/v3/auth/account/details",
    });
    expect(() => app.cache.getData("account")).toThrow();
    route("/account/details", () => json({ status: "success", data: {} }));
    await app.user.getAccountDetails();
    expect(() => app.cache.getData("ban")).toThrow();
  });

  it("propagates malformed service responses", async () => {
    const app = await helpers();
    route("/account/details", () => new Response("not json", { status: 200 }));
    await expect(app.user.getAccountDetails()).rejects.toThrow();
  });

  it("propagates server failures", async () => {
    const app = await helpers();
    route("/account/details", () => new Response("", { status: 503 }));
    await expect(app.user.getAccountDetails()).rejects.toThrow();
  });
});
