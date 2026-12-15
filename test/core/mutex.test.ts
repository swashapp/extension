import { describe, expect, it } from "vitest";

import { Mutex } from "@/core/base/mutex.lock";

const tick = () => new Promise((resolve) => setImmediate(resolve));

describe("mutex", () => {
  it("lets one holder in at a time", async () => {
    const mutex = new Mutex();
    let inside = 0;
    let most = 0;
    const work = async () => {
      await mutex.lock();
      try {
        inside++;
        most = Math.max(most, inside);
        await tick();
        inside--;
      } finally {
        mutex.unlock();
      }
    };
    await Promise.all([work(), work(), work(), work()]);
    expect(most).toBe(1);
  });

  it("admits waiters in the order they asked", async () => {
    const mutex = new Mutex();
    const order: number[] = [];
    await mutex.lock();
    const waiters = [1, 2, 3].map(async (id) => {
      await mutex.lock();
      order.push(id);
      mutex.unlock();
    });
    await tick();
    expect(order).toEqual([]);
    mutex.unlock();
    await Promise.all(waiters);
    expect(order).toEqual([1, 2, 3]);
  });

  it("can be taken again after a holder that threw releases it", async () => {
    const mutex = new Mutex();
    await expect(
      (async () => {
        await mutex.lock();
        try {
          throw new Error("synthetic failure");
        } finally {
          mutex.unlock();
        }
      })(),
    ).rejects.toThrow("synthetic failure");

    let entered = false;
    await mutex.lock().then(() => (entered = true));
    expect(entered).toBe(true);
    mutex.unlock();
  });

  it("does not admit a waiter until the holder unlocks", async () => {
    const mutex = new Mutex();
    await mutex.lock();
    let entered = false;
    const waiter = mutex.lock().then(() => (entered = true));
    await tick();
    expect(entered).toBe(false);
    mutex.unlock();
    await waiter;
    expect(entered).toBe(true);
  });
});
