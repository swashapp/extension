import clsx from "clsx";
import { ReactNode, useCallback, useContext, useId, useState } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { OnboardingFlows } from "@/enums/onboarding.enum";
import { Button } from "@/ui/components/button/button";
import { InputBase } from "@/ui/components/input/input-base";
import { Label } from "@/ui/components/label/label";
import { OnboardingPage } from "@/ui/components/onboarding/onboarding-page";
import { OnboardingContext } from "@/ui/context/onboarding.context";
import { isValidEmail, isValidPassword } from "@/utils/validator.util";
import NextIcon from "~/images/icons/arrow-1.svg?react";

import styles from "./onboarding-welcome.module.css";

export function OnboardingWelcome(): ReactNode {
  const {
    email: contextEmail,
    setFlow,
    setEmail: contextSetEmail,
    setPassword,
    next,
  } = useContext(OnboardingContext);

  const [email, setEmail] = useState<string>(contextEmail);
  const [masterPass, setMasterPass] = useState<string>("");
  const [error, setError] = useState<boolean>(false);
  const emailId = useId();
  const passwordId = useId();

  const login = useCallback(() => {
    if (!isValidEmail(email) || !isValidPassword(masterPass)) return;

    setFlow(OnboardingFlows.LOGIN);
    contextSetEmail(email);
    setPassword(masterPass);
    next();
  }, [contextSetEmail, email, masterPass, next, setFlow, setPassword]);

  const signUp = () => {
    setFlow(OnboardingFlows.REGISTER);
    contextSetEmail(email);
    next();
  };

  return (
    <OnboardingPage
      title={"Welcome back"}
      intro={"Log in to keep earning from your data."}
    >
      <Label id={emailId} text={"Email"}>
        <InputBase
          id={emailId}
          type={"email"}
          name={"email"}
          placeholder={"example@email.com"}
          value={email}
          error={error}
          autoFocus={true}
          onBlur={() => {
            setError(email !== "" && !isValidEmail(email));
          }}
          onChange={(e) => {
            setEmail(e.target.value);
          }}
        />
      </Label>
      <Label id={passwordId} text={"Password"}>
        <InputBase
          id={passwordId}
          type={"password"}
          name={"password"}
          placeholder={"Enter your password"}
          value={masterPass}
          onChange={(e) => {
            setMasterPass(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") login();
          }}
        />
      </Label>
      <Button
        text={"Log in"}
        className={"full-width-button"}
        color={ButtonColors.PRIMARY}
        disabled={!isValidEmail(email) || !isValidPassword(masterPass)}
        onClick={() => {
          login();
        }}
      />
      <div className={"flex wrap align-center justify-between gap12"}>
        <button
          type={"button"}
          className={"text-link"}
          onClick={() => {
            setFlow(OnboardingFlows.RESTORE_BACKUP);
            contextSetEmail(email);
            next();
          }}
        >
          Forgot my credentials
        </button>
        <p>
          New here?{" "}
          <button type={"button"} className={"text-link"} onClick={signUp}>
            Create an account
          </button>
        </p>
      </div>
      <button
        type={"button"}
        className={clsx("inset", styles.notice)}
        onClick={signUp}
      >
        <span className={"flex col gap4"}>
          <span className={"bold"}>Registered before 13 February 2025?</span>
          <span className={"small muted"}>
            Sign up for the new version, then merge your old account in Account.
          </span>
        </span>
        <NextIcon
          className={clsx("rotate90", styles.next)}
          aria-hidden={true}
        />
      </button>
    </OnboardingPage>
  );
}
