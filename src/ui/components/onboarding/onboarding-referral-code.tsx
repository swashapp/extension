import { ReactNode, useContext, useId, useState } from "react";

import { InputBase } from "@/ui/components/input/input-base";
import { Label } from "@/ui/components/label/label";
import { NavigationButtons } from "@/ui/components/navigation-buttons/navigation-buttons";
import { OnboardingPage } from "@/ui/components/onboarding/onboarding-page";
import { OnboardingContext } from "@/ui/context/onboarding.context";

export function OnboardingReferralCode(): ReactNode {
  const {
    referral: contextReferral,
    setReferral: contextSetReferral,
    back,
    next,
  } = useContext(OnboardingContext);

  const [referral, setReferral] = useState<string>(contextReferral);
  const referralId = useId();

  return (
    <OnboardingPage
      title={"Referral code"}
      intro={
        "A referral code can increase your earnings. If you don't have one, leave the field empty."
      }
    >
      <div className={"flex col gap16"}>
        <Label id={referralId} text={"Referral code (optional)"}>
          <InputBase
            id={referralId}
            name={"referral"}
            placeholder={"Enter referral code or leave it empty"}
            value={referral}
            onChange={(e) => {
              setReferral(e.target.value);
            }}
          />
        </Label>
      </div>
      <NavigationButtons
        onBack={() => back(2)}
        onNext={() => {
          contextSetReferral(referral);
          next();
        }}
        nextButtonText={"Continue"}
      />
    </OnboardingPage>
  );
}
