import { describe, expect, it, vi } from "vitest";

describe("connection notice decisions", () => {
  it("shows a notice after five consecutive failures and resets the count on a response", async () => {
    vi.stubGlobal("navigator", { onLine: true });
    const connection = await import("@/utils/connection.util");
    const listener = vi.fn();
    const unsubscribe = connection.onConnectionProblem(listener);
    const failure = new Error("failed to fetch");
    for (let i = 0; i < 4; i++) connection.noteRequest(failure);
    expect(listener).not.toHaveBeenCalled();
    connection.noteRequest();
    for (let i = 0; i < 4; i++) connection.noteRequest(failure);
    expect(listener).not.toHaveBeenCalled();
    connection.noteRequest(failure);
    expect(listener).toHaveBeenLastCalledWith("network");
    connection.clearConnectionProblem();
    expect(listener).toHaveBeenLastCalledWith(undefined);
    unsubscribe();
  });

  it("shows an offline notice on the first network failure", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    const connection = await import("@/utils/connection.util");
    const listener = vi.fn();
    const unsubscribe = connection.onConnectionProblem(listener);
    connection.noteRequest(new Error("failed to fetch"));
    expect(listener).toHaveBeenCalledWith("offline");
    unsubscribe();
  });
});
