import { ReactNode, useContext, useMemo, useId, useState } from "react";

import { InputBase } from "@/ui/components/input/input-base";
import { Label } from "@/ui/components/label/label";
import { NavigationButtons } from "@/ui/components/navigation-buttons/navigation-buttons";
import { OnboardingPage } from "@/ui/components/onboarding/onboarding-page";
import { OnboardingContext } from "@/ui/context/onboarding.context";
import { isValidPassword } from "@/utils/validator.util";

export function OnboardingSetPassword(): ReactNode {
  const { setPassword, back, next } = useContext(OnboardingContext);

  const [masterPass, setMasterPass] = useState<string>("");
  const [confirmMasterPass, setConfirmMasterPass] = useState<string>("");
  const passwordId = useId();
  const confirmId = useId();

  const isPasswordValid = useMemo(
    () => masterPass === confirmMasterPass && isValidPassword(masterPass),
    [masterPass, confirmMasterPass],
  );

  return (
    <OnboardingPage
      title={"Create your master password"}
      intro={
        "It lets you into your Swash account on other devices. Store it somewhere safe and keep it to yourself."
      }
    >
      <div className={"flex col gap16"}>
        <Label id={passwordId} text={"Master password"}>
          <InputBase
            id={passwordId}
            type={"password"}
            name={"password"}
            placeholder={"Enter your master password"}
            value={masterPass}
            autoFocus={true}
            onChange={(e) => {
              setMasterPass(e.target.value);
            }}
          />
        </Label>
        <Label id={confirmId} text={"Repeat master password"}>
          <InputBase
            id={confirmId}
            type={"password"}
            name={"confirm password"}
            placeholder={"Enter your master password again"}
            value={confirmMasterPass}
            onChange={(e) => {
              setConfirmMasterPass(e.target.value);
            }}
          />
        </Label>
      </div>
      <NavigationButtons
        onBack={() => back()}
        onNext={() => {
          if (isPasswordValid) {
            setPassword(masterPass);
            next();
          }
        }}
        nextButtonText={"Set password"}
        disableNext={!isPasswordValid}
      />
    </OnboardingPage>
  );
}
