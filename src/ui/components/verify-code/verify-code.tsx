import clsx from "clsx";
import { ReactNode, useCallback, useId, useMemo, useState } from "react";

import { Countdown } from "@/ui/components/countdown/countdown";
import { InputBase } from "@/ui/components/input/input-base";
import { Label } from "@/ui/components/label/label";
import { NavigationButtons } from "@/ui/components/navigation-buttons/navigation-buttons";
import { OnboardingPage } from "@/ui/components/onboarding/onboarding-page";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";

import styles from "./verify-code.module.css";

export function VerifyCode({
  className = "",
  text,
  nextButtonText,
  onBack,
  onNext,
  onResetCountdown,
  page = false,
}: {
  className?: string;
  page?: boolean;
  text: string;
  nextButtonText: string;
  onBack: () => void;
  onNext: (code: string) => void;
  onResetCountdown?: () => void | Promise<void>;
}): ReactNode {
  const { safeRun } = useErrorHandler();

  const codeId = useId();
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState("");
  const [over, setOver] = useState(false);

  const isCodeValid = useMemo(() => code.length >= 6, [code.length]);

  const onOver = useCallback(() => {
    setOver(true);
  }, []);

  const onRetry = useCallback(async () => {
    setLoading(true);
    safeRun(
      async () => {
        onResetCountdown && (await onResetCountdown());
        setOver(false);
      },
      { finally: () => setLoading(false) },
    );
  }, [onResetCountdown, safeRun]);

  const kind = text.includes("@") ? "email" : "phone";
  const title = `Check your ${kind}`;
  const intro = (
    <>
      We sent a verification code to <b>{text}</b>. Enter it below to continue.
    </>
  );
  const body = (
    <div className={"flex col gap8"}>
      <Label id={codeId} text={"Verification code"}>
        <InputBase
          id={codeId}
          type={"text"}
          name={"code"}
          inputMode={"numeric"}
          autoComplete={"one-time-code"}
          placeholder={"Enter the code"}
          value={code}
          autoFocus={true}
          onChange={(e) => {
            setCode(e.target.value.replace(/[^0-9]/g, ""));
          }}
        />
      </Label>
      <p className={"small muted"} aria-live={"polite"}>
        Didn&apos;t get a code?{" "}
        {over ? (
          loading ? (
            <span className={"bold"}>Sending…</span>
          ) : (
            <button type={"button"} className={styles.again} onClick={onRetry}>
              Send a new code
            </button>
          )
        ) : (
          <>
            You can ask for a new one in{" "}
            <Countdown
              minutes={2}
              seconds={0}
              className={"bold"}
              onOver={onOver}
            />
          </>
        )}
      </p>
    </div>
  );
  const navigation = (
    <NavigationButtons
      onBack={onBack}
      onNext={() => {
        onNext(code);
      }}
      nextButtonText={nextButtonText}
      disableNext={!isCodeValid}
    />
  );

  // Onboarding shows it as one of its steps; dialogs show it on its own.
  if (page)
    return (
      <OnboardingPage title={title} intro={intro} navigation={navigation}>
        {body}
      </OnboardingPage>
    );

  return (
    <div className={clsx("flex col gap24", className)}>
      <div className={"flex col gap8"}>
        <h2 className={"card-title"}>{title}</h2>
        <p className={"muted"}>{intro}</p>
      </div>
      {body}
      {navigation}
    </div>
  );
}
