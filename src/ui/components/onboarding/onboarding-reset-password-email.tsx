import { ReactNode, useCallback, useContext, useId, useState } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { SUPPORT_URLS } from "@/paths";
import { BackButton } from "@/ui/components/button/back";
import { Button } from "@/ui/components/button/button";
import { InputBase } from "@/ui/components/input/input-base";
import { Label } from "@/ui/components/label/label";
import { OnboardingPage } from "@/ui/components/onboarding/onboarding-page";
import { OnboardingContext } from "@/ui/context/onboarding.context";
import { isValidEmail } from "@/utils/validator.util";

export function OnboardingResetPasswordEmail(): ReactNode {
  const {
    email: contextEmail,
    setEmail: contextSetEmail,
    back,
    next,
  } = useContext(OnboardingContext);
  const [email, setEmail] = useState<string>(contextEmail);
  const [acceptEmail, setAcceptEmail] = useState<boolean | undefined>();
  const emailId = useId();

  const isEmailValid = useCallback(() => {
    setAcceptEmail(isValidEmail(email));
  }, [email]);

  return (
    <OnboardingPage
      title={"Reset your master password"}
      navigation={
        <BackButton
          text={"Go back to restore options"}
          onClick={() => back()}
        />
      }
    >
      <Label id={emailId} text={"Email"}>
        <InputBase
          id={emailId}
          type={"email"}
          name={"email"}
          placeholder={"example@email.com"}
          value={email}
          error={acceptEmail === false}
          onBlur={isEmailValid}
          autoFocus={true}
          onChange={(e) => {
            setEmail(e.target.value);
          }}
        />
      </Label>
      <div className={"flex col gap16"}>
        <Button
          text={"Reset password"}
          className={"full-width-button"}
          color={ButtonColors.PRIMARY}
          disabled={!acceptEmail}
          onClick={() => {
            contextSetEmail(email);
            next();
          }}
        />
        <p>
          Still having trouble?{" "}
          <a href={SUPPORT_URLS.home} target={"_blank"} rel={"noreferrer"}>
            <span className={"bold"}>Get help</span>
          </a>
        </p>
      </div>
    </OnboardingPage>
  );
}
