import clsx from "clsx";
import { ReactNode, useContext } from "react";

import { OnboardingFlows } from "@/enums/onboarding.enum";
import { BackButton } from "@/ui/components/button/back";
import { OnboardingPage } from "@/ui/components/onboarding/onboarding-page";
import { OnboardingContext } from "@/ui/context/onboarding.context";
import NextIcon from "~/images/icons/arrow-1.svg?react";

import styles from "./onboarding-restore-options.module.css";

const OPTIONS = [
  {
    flow: OnboardingFlows.RESTORE_BACKUP,
    title: "I have my backup file or private key",
    text: "Log in again with your saved backup.",
  },
  {
    flow: OnboardingFlows.RESET_PASSWORD,
    title: "I remember my email but forgot my password",
    text: "Reset your master password by email.",
  },
  {
    flow: OnboardingFlows.SETUP_ACCOUNT,
    title: "I forgot my email, password and backup",
    text: "Set up a new account.",
  },
];

export function OnboardingRestoreOptions(): ReactNode {
  const { setFlow, back, next } = useContext(OnboardingContext);

  return (
    <OnboardingPage
      title={"Restore your account"}
      intro={"Choose what you still have."}
      navigation={
        <BackButton text={"Go back to log in"} onClick={() => back()} />
      }
    >
      <div className={"flex col gap12"}>
        {OPTIONS.map((option) => (
          <button
            key={option.title}
            type={"button"}
            className={clsx("inset", styles.option)}
            onClick={() => {
              setFlow(option.flow);
              next();
            }}
          >
            <span className={"flex col gap4"}>
              <span className={"bold"}>{option.title}</span>
              <span className={"small muted"}>{option.text}</span>
            </span>
            <NextIcon
              className={clsx("rotate90", styles.arrow)}
              aria-hidden={true}
            />
          </button>
        ))}
      </div>
    </OnboardingPage>
  );
}
