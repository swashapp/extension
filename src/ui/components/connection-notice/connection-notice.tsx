import clsx from "clsx";
import { ReactNode } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { SystemMessage } from "@/enums/message.enum";
import { Button } from "@/ui/components/button/button";

import styles from "./connection-notice.module.css";

export type ConnectionProblem = "offline" | "network" | "service";

// The background reports these failures by message (api.service.ts); the
// dispatcher passes on only the message, lowercased by BaseError.
const NETWORK_ERRORS = [
  SystemMessage.FAILED_NETWORK_API_CALL,
  "failed to fetch",
  "networkerror",
].map((text) => text.toLowerCase());
const SERVICE_ERRORS = [
  SystemMessage.FAILED_API_CALL,
  SystemMessage.TIMEOUT_API_CALL,
].map((text) => text.toLowerCase());

export function connectionProblemOf(
  error: unknown,
): ConnectionProblem | undefined {
  const message = String(
    (error as { message?: string })?.message ?? "",
  ).toLowerCase();
  const network = NETWORK_ERRORS.some((text) => message.includes(text));
  if (!network && !SERVICE_ERRORS.some((text) => message.includes(text)))
    return undefined;
  if (navigator.onLine === false) return "offline";
  return network ? "network" : "service";
}

// The dashboard shell listens for connection problems from any page. While it
// listens, a failed request raises its notice instead of a toast; the popup
// and new tab have no notice and keep their toasts.
type Listener = (problem: ConnectionProblem) => void;
const listeners = new Set<Listener>();

export function onConnectionProblem(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Returns true when a notice will explain the problem.
export function reportConnectionProblem(problem: ConnectionProblem): boolean {
  listeners.forEach((listener) => listener(problem));
  return listeners.size > 0;
}

const Copy: Record<ConnectionProblem, { title: string; text: string }> = {
  offline: {
    title: "You’re offline",
    text: "Some details may be missing or out of date. Swash will refresh them as soon as you’re back online.",
  },
  network: {
    title: "Swash can’t connect",
    text: "Your balance, history and offers can’t load. Check your internet connection, VPN or firewall, then try again.",
  },
  service: {
    title: "Swash can’t reach its servers",
    text: "Your balance, history and offers can’t load right now. This is on Swash’s side and usually passes in a few minutes.",
  },
};

// An attention card under the page title, for when the Swash service does
// not answer. The UID stays in the top bar from the saved details.
export function ConnectionNotice({
  problem,
  retrying,
  onRetry,
}: {
  problem: ConnectionProblem;
  retrying: boolean;
  onRetry: () => void;
}): ReactNode {
  const copy = Copy[problem];
  return (
    <section
      className={clsx("surface-card is-attn", styles.notice)}
      role={"status"}
      aria-labelledby={"connection-title"}
    >
      <span className={styles.mark} aria-hidden={true}>
        <svg viewBox={"0 0 24 24"}>
          {problem !== "service" ? (
            <path
              d={
                "M2 8.8a15 15 0 0 1 20 0M5.5 12.4a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01M3 3l18 18"
              }
            />
          ) : (
            <path
              d={
                "M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 17.7 8.6 4.7 4.7 0 0 1 17.5 18H7ZM12 10.5v3.2M12 16.2h.01"
              }
            />
          )}
        </svg>
      </span>
      <div className={styles.body}>
        <h2 id={"connection-title"} className={styles.title}>
          {copy.title}
        </h2>
        <p className={styles.text}>{copy.text}</p>
      </div>
      <Button
        text={"Try again"}
        color={ButtonColors.SECONDARY}
        loading={retrying}
        loadingText={"Trying…"}
        className={styles.retry}
        onClick={onRetry}
      />
    </section>
  );
}
