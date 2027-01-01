import { PlatformOS } from "@/enums/platform.enum";
import { Message } from "@/types/message.type";
import { purgeString } from "@/utils/string.util";

const OS: Partial<Record<string, string>> = {
  [PlatformOS.WINDOWS]: "Windows",
  [PlatformOS.MAC]: "macOS",
  [PlatformOS.IOS]: "iOS",
  [PlatformOS.IPADOS]: "iPadOS",
  [PlatformOS.LINUX]: "Linux",
  [PlatformOS.ANDROID]: "Android",
  [PlatformOS.CROS]: "ChromeOS",
  [PlatformOS.OPENBSD]: "OpenBSD",
};

// Other browsers also name Chrome in the user agent, so Chrome comes last.
const BROWSERS: [string, RegExp][] = [
  ["Edge", /Edg\w*\/(\d+)/],
  ["Opera", /OPR\/(\d+)/],
  ["Firefox", /Firefox\/(\d+)/],
  ["Chrome", /Chrome\/(\d+)/],
];

const known = (value?: string) =>
  value && value.toLowerCase() !== "unknown" ? value : "";

function browserOf(agent = ""): string {
  for (const [name, pattern] of BROWSERS) {
    const match = pattern.exec(agent);
    if (match) return `${name} ${match[1]}`;
  }
  return agent;
}

function deviceOf(platform: Message["identity"]["platform"]): string {
  const os = known(platform?.osName);
  const system = [OS[os] ?? os, known(platform?.osVersion)]
    .filter(Boolean)
    .join(" ");
  return [system, known(platform?.arch)].filter(Boolean).join(", ");
}

function languageOf(code = ""): string {
  try {
    return new Intl.DisplayNames("en", { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

// Everything about the member and the device that leaves with an item, as
// label and value: the member first, then the device, then the identifiers.
// Empty values are left out. The Raw tab has the exact values.
export function sentWith(message: Message): [string, string][] {
  const identity = message.identity ?? {};
  const rows: [string, string | undefined][] = [
    ["Age", identity.age],
    ["Gender", identity.gender],
    ["Income", identity.income],
    ["Location", [identity.city, identity.country].filter(Boolean).join(", ")],
    ["Language", languageOf(identity.language)],
    ["Device", deviceOf(identity.platform)],
    ["Browser", browserOf(identity.agent)],
    ["Swash version", message.header?.version],
    ["Wallet", purgeString(identity.publisherId ?? "", 6)],
    ["Anonymous ID", purgeString(identity.uid ?? "", 6)],
    ["Session ID", purgeString(identity.sessionId ?? "", 6)],
  ];
  return rows.filter((row): row is [string, string] => !!row[1]);
}
