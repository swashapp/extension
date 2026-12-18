import { ReactNode, useContext } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { OnboardingFlows } from "@/enums/onboarding.enum";
import { helper } from "@/helper";
import { DASHBOARD_PATHS } from "@/paths";
import { Button } from "@/ui/components/button/button";
import { OnboardingPage } from "@/ui/components/onboarding/onboarding-page";
import { DashboardContext } from "@/ui/context/dashboard.context";
import { OnboardingContext } from "@/ui/context/onboarding.context";

// The last step. Collection starts only when the person turns Swash on here;
// "Not now" leaves it off, as the old close button did.
export function OnboardingCompleted(): ReactNode {
  const { update } = useContext(DashboardContext);
  const { flow } = useContext(OnboardingContext);

  const finish = async (active: boolean) => {
    await helper("coordinator").set("isActive", active);
    await update(DASHBOARD_PATHS.earnings);
  };

  return (
    <OnboardingPage
      title={
        flow === OnboardingFlows.REGISTER
          ? "Your account is ready"
          : "You're logged in"
      }
      intro={
        flow === OnboardingFlows.REGISTER
          ? "Your Swash account has been created."
          : "Logged in to your account successfully."
      }
    >
      <p>
        When you use Swash, you’re in control of the data you share. You can
        always control what Swash collects on the Your data page, or pause it at
        any time from the Swash popup.
      </p>
      <p className={"bold"}>
        Swash can only collect your data after you turn it on.
      </p>
      <div className={"flex col gap12"}>
        <Button
          text={"Turn Swash on"}
          className={"full-width-button"}
          onClick={() => finish(true)}
        />
        <Button
          text={"Not now"}
          className={"full-width-button"}
          color={ButtonColors.SECONDARY}
          onClick={() => finish(false)}
        />
      </div>
    </OnboardingPage>
  );
}
