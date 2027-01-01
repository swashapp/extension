import { describe, expect, it } from "vitest";

import { Message } from "@/types/message.type";
import { sentWith } from "@/ui/components/data-accordion/sent-with";

const CHROME =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";

function message(identity: object, header: object = {}): Message {
  return { header, identity, data: {} } as unknown as Message;
}

describe("what is sent with an item", () => {
  it("lists the member, the device, then the identifiers in plain words", () => {
    expect(
      sentWith(
        message(
          {
            publisherId: `0x${"a".repeat(40)}`,
            uid: "b".repeat(64),
            sessionId: "c".repeat(32),
            country: "Synthetica",
            city: "Testville",
            age: "35",
            gender: "Female",
            income: "$1 - $2",
            language: "en-US",
            agent: CHROME,
            platform: { arch: "arm64", osName: "mac", osVersion: "10.15.7" },
          },
          { version: "4.0.0" },
        ),
      ),
    ).toEqual([
      ["Age", "35"],
      ["Gender", "Female"],
      ["Income", "$1 - $2"],
      ["Location", "Testville, Synthetica"],
      ["Language", "American English"],
      ["Device", "macOS 10.15.7, arm64"],
      ["Browser", "Chrome 141"],
      ["Swash version", "4.0.0"],
      ["Wallet", "0xaaaa...aaaaaa"],
      ["Anonymous ID", "bbbbbb...bbbbbb"],
      ["Session ID", "cccccc...cccccc"],
    ]);
  });

  it("leaves out what is empty or unknown", () => {
    expect(
      sentWith(
        message({
          city: "",
          country: "Synthetica",
          age: "",
          gender: "",
          language: "not a language",
          platform: { arch: "Unknown", osName: "win", osVersion: "Unknown" },
        }),
      ),
    ).toEqual([
      ["Location", "Synthetica"],
      ["Language", "not a language"],
      ["Device", "Windows"],
    ]);
    expect(sentWith(message({}))).toEqual([]);
  });

  it.each([
    [`${CHROME} Edg/140.0.0.0`, "Edge 140"],
    [`${CHROME} OPR/120.0.0.0`, "Opera 120"],
    ["Mozilla/5.0 (X11; Linux x86_64; rv:143.0) Firefox/143.0", "Firefox 143"],
    ["Synthetic agent", "Synthetic agent"],
  ])("names the browser in %s", (agent, name) => {
    expect(sentWith(message({ agent }))).toEqual([["Browser", name]]);
  });
});
