import { expect, it } from "vitest";

import { DASHBOARD_PATHS } from "@/paths";

import { pageFor } from "./harness";

it("shows a waiting item as details, with its exact data under Raw", async () => {
  const page = await pageFor(`#${DASHBOARD_PATHS.data}`, {
    page: "dashboard.html",
    respond: {
      "coordinator.get:stage": "ready",
      "message.getGreaterThan": [
        {
          id: 1,
          timestamp: Date.now(),
          message: {
            origin: "https://example.test/",
            header: { module: "search_synthetic", category: "Search" },
            identity: {
              city: "Testville",
              country: "Synthetica",
              platform: { arch: "arm64", osName: "mac", osVersion: "10.15.7" },
            },
            data: { query: "synthetic query" },
          },
        },
      ],
    },
  });
  await page.getByRole("button", { name: /^example\.test/ }).click();
  const tabs = page.getByRole("tablist", { name: "View" }).getByRole("tab");
  expect(await tabs.allTextContents()).toEqual(["Details", "Raw"]);
  const panel = page.getByRole("tabpanel");
  expect(await panel.locator("dt, dd").allTextContents()).toEqual([
    "Query",
    "synthetic query",
  ]);
  expect(await panel.getByRole("listitem").allTextContents()).toEqual([
    "Location Testville, Synthetica",
    "Device macOS 10.15.7, arm64",
  ]);
  await tabs.nth(1).click();
  await panel.getByText('"osName"').waitFor();
});
