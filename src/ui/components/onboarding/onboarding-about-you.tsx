import clsx from "clsx";
import { ReactNode, useContext } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { Button } from "@/ui/components/button/button";
import { OnboardingPage } from "@/ui/components/onboarding/onboarding-page";
import { ProfileQuestions } from "@/ui/components/profile-questions/profile-questions";
import { OnboardingContext } from "@/ui/context/onboarding.context";

import styles from "./onboarding-about-you.module.css";

// A skippable step: the seven profile questions, asked once after sign-up.
// The wording is a draft for the owner to review.
export function OnboardingAboutYou(): ReactNode {
  const { next } = useContext(OnboardingContext);

  return (
    <OnboardingPage
      wide
      title={"About you"}
      intro={
        "Seven quick questions help Swash describe your data to buyers as part of a group, never as you. You can skip them now and answer later in Account › Profile."
      }
    >
      <ProfileQuestions
        footer={({ save, saving, complete }) => (
          <div className={clsx("flex row align-center gap12", styles.actions)}>
            <Button
              text={"Skip for now"}
              color={ButtonColors.SECONDARY}
              onClick={() => next()}
            />
            <Button
              text={"Save and continue"}
              color={ButtonColors.PRIMARY}
              loading={saving}
              disabled={!complete}
              onClick={async () => {
                if (await save()) next();
              }}
            />
          </div>
        )}
      />
    </OnboardingPage>
  );
}
