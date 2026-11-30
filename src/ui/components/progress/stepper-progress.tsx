import clsx from "clsx";
import { ReactNode } from "react";

import styles from "./stepper-progress.module.css";

type Status = "pending" | "error" | "success";
type State = "done" | "pending" | "error" | "todo";

const STATE_TEXT: Record<State, string> = {
  done: "done",
  pending: "in progress",
  error: "failed",
  todo: "not started",
};

function stateOf(index: number, activeStep: number, status: Status): State {
  if (index < activeStep) return "done";
  if (index > activeStep) return "todo";
  return status === "success" ? "done" : status;
}

function Marker({ state }: { state: State }): ReactNode {
  if (state === "done")
    return (
      <svg viewBox={"0 0 16 16"} aria-hidden={true}>
        <path d={"M3.5 8.5l3 3 6-7"} />
      </svg>
    );
  if (state === "error")
    return (
      <svg viewBox={"0 0 16 16"} aria-hidden={true}>
        <path d={"M4.5 4.5l7 7M11.5 4.5l-7 7"} />
      </svg>
    );
  return null;
}

// Withdrawal steps coloured by status: done steps green, the current step
// yellow while it runs or red if it failed, later steps outlined. The line
// into a step runs under its marker, so it always meets both markers.
export function StepperProgress({
  steps,
  status,
  activeStep,
}: {
  steps: { text: string }[];
  status: Status;
  activeStep: number;
}): ReactNode {
  return (
    <div className={styles.frame}>
      <ol className={styles.steps}>
        {steps.map(({ text }, index) => {
          const state = stateOf(index, activeStep, status);
          return (
            <li
              key={text}
              className={clsx(styles.step, styles[state])}
              aria-current={index === activeStep ? "step" : undefined}
            >
              <span className={styles.marker}>
                <Marker state={state} />
              </span>
              <span className={styles.text}>
                {text}
                <span className={"sr-only"}>, {STATE_TEXT[state]}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
