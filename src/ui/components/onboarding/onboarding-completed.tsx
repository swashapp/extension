import { ReactNode, useContext } from "react";

import { DASHBOARD_PATHS } from "@/paths";
import { Consent } from "@/ui/components/consent/consent";
import { askForSiteAccess } from "@/ui/components/grant-permission/grant-permission-alert";
import { OnboardingPage } from "@/ui/components/onboarding/onboarding-page";
import { DashboardContext } from "@/ui/context/dashboard.context";

// The last step of sign-up, login, and restore. Collection starts only when
// the person accepts here (ADR 0055).
export function OnboardingCompleted(): ReactNode {
  const { update } = useContext(DashboardContext);

  return (
    <OnboardingPage wide>
      <Consent
        onSaved={async (accepted) => {
          await update(DASHBOARD_PATHS.earnings);
          if (accepted) await askForSiteAccess();
        }}
      />
    </OnboardingPage>
  );
}
