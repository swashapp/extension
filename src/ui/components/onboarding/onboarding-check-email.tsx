import { ReactNode, useContext, useId, useMemo, useState } from "react";

import { Checkbox } from "@/ui/components/checkbox/checkbox";
import { InputBase } from "@/ui/components/input/input-base";
import { Label } from "@/ui/components/label/label";
import { NavigationButtons } from "@/ui/components/navigation-buttons/navigation-buttons";
import { OnboardingPage } from "@/ui/components/onboarding/onboarding-page";
import { OnboardingContext } from "@/ui/context/onboarding.context";
import { isValidEmail } from "@/utils/validator.util";

export function OnboardingCheckEmail(): ReactNode {
  const {
    email: contextEmail,
    setEmail: contextSetEmail,
    back,
    next,
  } = useContext(OnboardingContext);

  const [email, setEmail] = useState<string>(contextEmail);
  const [acceptAccess, setAcceptAccess] = useState<boolean>(false);
  const [acceptChange, setAcceptChange] = useState<boolean>(false);
  const [acceptProfile, setAcceptProfile] = useState<boolean>(false);
  const [error, setError] = useState<boolean>(false);
  const emailId = useId();

  const isOptionChecked = useMemo(
    () => acceptAccess && acceptChange && acceptProfile,
    [acceptAccess, acceptChange, acceptProfile],
  );

  return (
    <OnboardingPage
      title={"Your email"}
      intro={"You sign in with this email, and it cannot be changed later."}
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
      <div className={"flex col gap12"}>
        <Checkbox
          checked={acceptAccess}
          onChange={() => {
            setAcceptAccess(!acceptAccess);
          }}
          label={<p>I can access this email address.</p>}
        />
        <Checkbox
          checked={acceptChange}
          onChange={() => {
            setAcceptChange(!acceptChange);
          }}
          label={
            <p>I confirm that I understand I cannot change my email later.</p>
          }
        />
        <Checkbox
          checked={acceptProfile}
          onChange={() => {
            setAcceptProfile(!acceptProfile);
          }}
          label={
            <p>
              I confirm that I understand that I cannot access my profile
              without it.
            </p>
          }
        />
      </div>
      <NavigationButtons
        onBack={() => back()}
        onNext={async () => {
          contextSetEmail(email);
          if (isValidEmail(email) && isOptionChecked) next();
        }}
        nextButtonText={"Confirm"}
        disableNext={!isValidEmail(email) || !isOptionChecked}
      />
    </OnboardingPage>
  );
}
