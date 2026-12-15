import { describe, expect, it } from "vitest";

import { CloudServices } from "@/enums/cloud.enum";

import { putTab, tabs } from "../fakes/browser";

import { install } from "./helpers";

// Cloud backup opens a sign-in tab and waits for the provider to redirect it
// to a URL that carries the access token.
const REDIRECT = "https://swashapp.io/oauth#access_token=tok-1";
const ENTRY = { name: CloudServices.GOOGLE_DRIVE, ttl: 60_000 };

async function oauth() {
  await install();
  // Import after the worker starts so the test shares its module state.
  return import("@/core/events/oauth");
}

describe("cloud sign-in tab", () => {
  it("gets the token when the tab finishes loading at once", async () => {
    const { waitForOAuthToken } = await oauth();
    putTab({ id: 41, url: REDIRECT });

    const token = waitForOAuthToken(41, ENTRY);
    // The provider redirects before the pending tab reaches session storage.
    await tabs.onUpdated.dispatch(41, { status: "complete" }, { id: 41 });

    await expect(token).resolves.toBe("tok-1");
  });
});
