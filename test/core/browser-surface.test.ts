/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it } from "vitest";

import { iconCalls, putTab, scripting, tabs } from "../fakes/browser";

import { activate, call, deactivate, install, settle } from "./helpers";

const COLLECTOR_SCRIPTS = ["AdsHandler", "AjaxHandler", "ContentHandler"];

async function registeredIds(): Promise<string[]> {
  const scripts = await scripting.getRegisteredContentScripts();
  return scripts.map((s: any) => s.id);
}

/** Simulates the user opening `url` in the focused tab. */
async function visit(url: string, id = 3) {
  putTab({ id, url, active: true });
  await tabs.onUpdated.dispatch(id, { url }, { id, url, active: true });
  await settle();
}

const lastIcon = () => iconCalls.at(-1)?.path["16"] as string;

describe("content scripts", () => {
  it("registers the collector scripts on web pages while Swash is on", async () => {
    await install();
    await activate();

    const scripts = await scripting.getRegisteredContentScripts();
    for (const id of COLLECTOR_SCRIPTS) {
      const script = scripts.find((s: any) => s.id === id);
      expect(script, id).toBeDefined();
      expect(script.matches).toEqual(["http://*/*", "https://*/*"]);
      expect(script.runAt).toBe("document_start");
    }
  });

  it("unregisters the collector scripts when Swash turns off", async () => {
    await install();
    await activate();
    await deactivate();

    const ids = await registeredIds();
    for (const id of COLLECTOR_SCRIPTS) expect(ids).not.toContain(id);
  });

  it("registers no collector scripts before Swash is turned on", async () => {
    await install();
    await settle();

    const ids = await registeredIds();
    for (const id of COLLECTOR_SCRIPTS) expect(ids).not.toContain(id);
  });
});

describe("toolbar icon", () => {
  it("shows active on a normal page while Swash is on", async () => {
    await install();
    await activate();
    await visit("https://example.com/");

    expect(lastIcon()).toMatch(/\/images\/swash\/active-16\.png$/);
  });

  it("shows inactive on a filtered domain", async () => {
    await install();
    await activate();
    await call("privacy", "addFilter", "https://example.com/");
    await visit("https://example.com/page");

    expect(lastIcon()).toMatch(/\/inactive-16\.png$/);
  });

  it("shows inactive while Swash is off", async () => {
    await install();
    await activate();
    await deactivate();
    await visit("https://example.com/");

    expect(lastIcon()).toMatch(/\/inactive-16\.png$/);
  });
});

describe("new tab page", () => {
  const FULLSCREEN = {
    fullscreen: true,
    notification: false,
    integrated: false,
  };

  async function openNewTab() {
    putTab({ id: 9, url: "chrome://newtab/" });
    await tabs.onCreated.dispatch({ id: 9, url: "chrome://newtab/" });
    await settle();
    return (await tabs.get(9)).url;
  }

  it("replaces the browser new tab when full-screen ads are on", async () => {
    await install();
    await activate();
    await call("preferences", "setAdsStatus", FULLSCREEN);

    expect(await openNewTab()).toBe(
      "chrome-extension://swash-test-extension/ui/new-tab.html",
    );
  });

  it("keeps the browser new tab when full-screen ads are off", async () => {
    await install();
    await activate();

    expect(await openNewTab()).toBe("chrome://newtab/");
  });

  it("keeps the browser new tab while Swash is off", async () => {
    await install();
    await activate();
    await call("preferences", "setAdsStatus", FULLSCREEN);
    await deactivate();

    expect(await openNewTab()).toBe("chrome://newtab/");
  });
});
