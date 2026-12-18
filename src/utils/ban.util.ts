export type BanKind = "account" | "device";

// The last ban the service reported and the call it refused. Kept until that
// call succeeds again, so the banned notice survives a refresh (ADR 0034).
export type StoredBan = { kind: BanKind; path: string };

// The user service rejects a banned account or device with one of these
// messages (users-services-v3 SystemError.BANNED_USER / BANNED_DEVICE).
// Shared by the background, which purges the cached account, and the
// dashboard, which shows the banned notice.
export function banKindOf(error: unknown): BanKind | undefined {
  const message = String((error as { message?: string })?.message ?? "");
  if (/account is banned/i.test(message)) return "account";
  if (/device is banned/i.test(message)) return "device";
  return undefined;
}
