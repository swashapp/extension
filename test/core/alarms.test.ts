import { describe, expect, it } from "vitest";

import { alarms } from "../fakes/browser";

import { activate, deactivate, install, settle } from "./helpers";

const FLUSH = "swash:flush-delayed-queue";
const CONFIG = "swash:config-refresh";

// Alarms replace the background timers: Chrome keeps them while the worker
// sleeps, and the shortest period it allows is one minute.
describe("alarms", () => {
  it("refresh the configuration every five minutes", async () => {
    await install();
    await settle();

    expect(await alarms.get(CONFIG)).toMatchObject({ periodInMinutes: 5 });
  });

  it("flush the delayed queue every minute only while Swash is on", async () => {
    await install();
    expect(await alarms.get(FLUSH)).toBeUndefined();

    await activate();
    expect(await alarms.get(FLUSH)).toMatchObject({ periodInMinutes: 1 });

    await deactivate();
    expect(await alarms.get(FLUSH)).toBeUndefined();
  });

  it("clear a flush alarm that fires while Swash is off", async () => {
    await install();
    await activate();
    await deactivate();
    await alarms.create(FLUSH, { periodInMinutes: 1 });

    await alarms.onAlarm.dispatch(await alarms.get(FLUSH));
    await settle();
    expect(await alarms.get(FLUSH)).toBeUndefined();
  });
});
