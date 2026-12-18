import { SystemMessage } from "@/enums/message.enum";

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

// Failed requests in a row, with no answer in between, before the dashboard
// shows its connection notice (owner: five). Until then each failure is a
// toast; an outage then shows once, as the notice (ADR 0034).
const FAILURES_BEFORE_NOTICE = 5;
let streak = 0;
let shown: ConnectionProblem | undefined;

type Listener = (problem: ConnectionProblem | undefined) => void;
const listeners = new Set<Listener>();

function announce(problem: ConnectionProblem | undefined) {
  shown = problem;
  listeners.forEach((listener) => listener(problem));
}

// Only the dashboard shell listens; the popup and new tab keep toasts.
export function onConnectionProblem(listener: Listener): () => void {
  listeners.add(listener);
  if (shown) listener(shown);
  return () => {
    listeners.delete(listener);
  };
}

// helper() records every request. An answer, even an error from the service,
// ends the streak; offline shows at once.
export function noteRequest(error?: unknown) {
  const problem = error === undefined ? undefined : connectionProblemOf(error);
  if (!problem) {
    streak = 0;
    return;
  }
  streak += 1;
  if (problem === "offline" || streak >= FAILURES_BEFORE_NOTICE)
    announce(problem);
}

export function showConnectionProblem(problem: ConnectionProblem) {
  announce(problem);
}

export function clearConnectionProblem() {
  streak = 0;
  announce(undefined);
}

// While the notice shows, the error handler leaves out connection toasts.
export function connectionNoticeShown(): boolean {
  return shown !== undefined && listeners.size > 0;
}
