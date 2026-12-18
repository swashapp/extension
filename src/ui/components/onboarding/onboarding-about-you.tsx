import clsx from "clsx";
import { ReactNode, useContext, useEffect, useRef, useState } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { helper } from "@/helper";
import { Button } from "@/ui/components/button/button";
import { OnboardingPage } from "@/ui/components/onboarding/onboarding-page";
import { ProfileQuestions } from "@/ui/components/profile-questions/profile-questions";
import { WaitingProgressBar } from "@/ui/components/progress/waiting-progress";
import { OnboardingContext } from "@/ui/context/onboarding.context";
import { countUnanswered } from "@/utils/profile.util";

import styles from "./onboarding-about-you.module.css";

// A skippable step: the seven profile questions, asked once after sign-up.
// A profile with all seven answers skips the step; a failed read shows it.
// The wording is a draft for the owner to review.
export function OnboardingAboutYou(): ReactNode {
  const { next } = useContext(OnboardingContext);
  const [checking, setChecking] = useState<boolean>(true);
  // The context gives a new `next` on every render; read the profile once.
  const nextRef = useRef(next);
  nextRef.current = next;

  useEffect(() => {
    let live = true;
    const check = async () => {
      let complete = false;
      try {
        complete =
          countUnanswered(await helper("user").getAdditionalInfo()) === 0;
      } catch {
        complete = false;
      }
      if (!live) return;
      if (complete) nextRef.current();
      else setChecking(false);
    };
    check().then();
    return () => {
      live = false;
    };
  }, []);

  if (checking) return <WaitingProgressBar showText={false} />;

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
