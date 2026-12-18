import { encryptKeystoreJsonSync, Wallet } from "ethers";
import { describe, expect, it, vi } from "vitest";

import { runtime, storage } from "../fakes/browser";
import { json, requests, route } from "../fakes/network";
import { startWorker } from "../fakes/worker";

import { call, fakeSwashApi, settle } from "./helpers";

const SALT = "legacy-salt";

/** Storage as a 2.x extension left it: the wallet encrypted with the salt. */
function legacyStorage() {
  const wallet = Wallet.createRandom();
  const encryptedWallet = encryptKeystoreJsonSync(
    { address: wallet.address, privateKey: wallet.privateKey },
    SALT,
    { scrypt: { N: 1024 } },
  );
  return {
    address: wallet.address,
    data: {
      configs: { salt: SALT, version: "2.5.0" },
      profile: { encryptedWallet },
      filters: [{ value: "*://legacy.test/*" }],
    },
  };
}

async function updateFrom2x(data: object) {
  fakeSwashApi();
  await storage.local.set(data);
  await startWorker();
  await runtime.onInstalled.dispatch({
    reason: "update",
    previousVersion: "2.5.0",
  });
  await settle();
}

function migrationStatus(reply: () => Response) {
  route("/user/v3/auth/account/migration", reply);
}

describe("update from a 2.x extension", () => {
  it("moves old storage to _backup and keeps the user's wallet", async () => {
    const legacy = legacyStorage();
    migrationStatus(() =>
      json({ status: "success", data: { migratable: true } }),
    );
    await updateFrom2x(legacy.data);

    const { _backup } = await storage.local.get("_backup");
    expect(_backup).toEqual(legacy.data);
    expect(await storage.local.get("configs")).toEqual({});
    expect(await call("wallet", "getAddress")).toBe(legacy.address);
  });

  it("asks a migratable user to migrate", async () => {
    migrationStatus(() =>
      json({ status: "success", data: { migratable: true } }),
    );
    await updateFrom2x(legacyStorage().data);

    expect(await call("coordinator", "get", "stage")).toBe("migrating");
    expect(requests.map((r) => r.url)).toContainEqual(
      expect.stringContaining("/user/v3/auth/account/migration"),
    );
  });

  it("sends a user who cannot migrate to onboarding", async () => {
    migrationStatus(() =>
      json({
        status: "success",
        data: { migratable: false, email: "user@example.test" },
      }),
    );
    await updateFrom2x(legacyStorage().data);

    expect(await call("coordinator", "get", "stage")).toBe("onboarding");
    const account = await call("cache", "getData", "account");
    expect(account.email).toBe("user@example.test");
  });

  it("falls back to migrating when the status check fails", async () => {
    migrationStatus(() => new Response(null, { status: 500 }));
    await updateFrom2x(legacyStorage().data);

    expect(await call("coordinator", "get", "stage")).toBe("migrating");
  });

  it("falls back to migrating when the old wallet cannot be read", async () => {
    await updateFrom2x({ configs: { version: "2.5.0" } });

    expect(await call("coordinator", "get", "stage")).toBe("migrating");
    const { _backup } = await storage.local.get("_backup");
    expect(_backup).toEqual({ configs: { version: "2.5.0" } });
  });

  it("keeps an earlier migration backup instead of replacing it", async () => {
    const legacy = legacyStorage();
    migrationStatus(() =>
      json({ status: "success", data: { migratable: true } }),
    );
    await updateFrom2x({
      _backup: legacy.data,
      configs: { version: "2.5.0", marker: "partial" },
    });

    const { _backup } = await storage.local.get("_backup");
    expect(_backup).toEqual(legacy.data);
    expect(await storage.local.get("configs")).toEqual({});
    expect(await call("wallet", "getAddress")).toBe(legacy.address);
  });

  it("preserves legacy data when saving the migration backup fails", async () => {
    const data = { configs: { version: "2.5.0", marker: "synthetic" } };
    await storage.local.set(data);
    await startWorker();
    const set = storage.local.set.bind(storage.local);
    vi.spyOn(storage.local, "set").mockImplementation(async (items) => {
      if ("_backup" in items) throw new Error("storage failed");
      await set(items);
    });
    await expect(
      runtime.onInstalled.dispatch({
        reason: "update",
        previousVersion: "2.5.0",
      }),
    ).rejects.toThrow("storage failed");
    const remaining = await storage.local.get();
    expect(Boolean(remaining.configs || remaining._backup)).toBe(true);
  });
});
