import { describe, expect, it } from "vitest";

import { restartWorker } from "../fakes/worker";

import { call, install } from "./helpers";

describe("concurrent settings changes", () => {
  it("keeps sequential protected-word changes after a worker restart", async () => {
    await install();
    await call("privacy", "addMask", "synthetic-one");
    await call("privacy", "addMask", "synthetic-two");
    await restartWorker();
    expect(await call("privacy", "get", "masks")).toEqual(
      expect.arrayContaining(["synthetic-one", "synthetic-two"]),
    );
  });

  it("keeps both protected words when they are added together", async () => {
    await install();
    await Promise.all([
      call("privacy", "addMask", "synthetic-one"),
      call("privacy", "addMask", "synthetic-two"),
    ]);
    expect(await call("privacy", "get", "masks")).toEqual(
      expect.arrayContaining(["synthetic-one", "synthetic-two"]),
    );
  });

  it("keeps both new-tab sites when they are added together", async () => {
    await install();
    const first = { title: "One", url: "https://one.example/", logo: "" };
    const second = { title: "Two", url: "https://two.example/", logo: "" };
    await Promise.all([
      call("preferences", "addNewTabSite", 11, first),
      call("preferences", "addNewTabSite", 12, second),
    ]);
    const tab = await call("preferences", "get", "new_tab");
    expect(tab.sites).toMatchObject({ 11: first, 12: second });
  });
});
