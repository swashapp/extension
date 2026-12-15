import { StyledEngineProvider } from "@mui/material";
import React, { ReactNode, useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";

import { InitialAccountInfoRes } from "@/core/data/initial-account";
import { helper } from "@/helper";
import { OnboardingRestoreBackup } from "@/ui/components/onboarding/onboarding-restore-backup";
import { OnboardingSetPassword } from "@/ui/components/onboarding/onboarding-set-password";
import { Popup } from "@/ui/components/popup/popup";
import { VerifyCode } from "@/ui/components/verify-code/verify-code";
import { DashboardContext } from "@/ui/context/dashboard.context";
import { OnboardingContext } from "@/ui/context/onboarding.context";
import { ThemeProvider } from "@/ui/context/theme.context";
import { Data } from "@/ui/pages/data";
import { Earnings } from "@/ui/pages/earnings";
import { Onboarding } from "@/ui/pages/onboarding";
import { Profile } from "@/ui/pages/profile";
import { Settings } from "@/ui/pages/settings";
import { UpgradeToV3 } from "@/ui/pages/upgrade-to-v3";
import { countUnanswered } from "@/utils/profile.util";

import "@/ui/styles/main.css";
import "@/ui/styles/common.css";

function VerifyFixture() {
  const [submitted, setSubmitted] = useState("");
  return (
    <>
      <VerifyCode
        text="person@example.test"
        nextButtonText="Continue"
        onBack={() => {}}
        onNext={setSubmitted}
      />
      <output>{submitted}</output>
    </>
  );
}

function RestoreFixture() {
  const [advanced, setAdvanced] = useState(false);
  const defaults = React.useContext(OnboardingContext);
  return (
    <OnboardingContext.Provider
      value={{ ...defaults, next: () => setAdvanced(true) }}
    >
      <OnboardingRestoreBackup />
      {advanced && <output>Restored</output>}
      <Popup />
      <ToastContainer />
    </OnboardingContext.Provider>
  );
}

function DataFixture() {
  const [active, setActive] = useState(true);
  const dashboard = React.useContext(DashboardContext);
  return (
    <DashboardContext.Provider
      value={{
        ...dashboard,
        active,
        setActive: async (value) => setActive(value),
      }}
    >
      <Data />
      <ToastContainer />
    </DashboardContext.Provider>
  );
}

// The password and the steps taken, for the onboarding password fixture.
function SetPasswordFixture() {
  const [steps, setSteps] = useState<string[]>([]);
  const defaults = React.useContext(OnboardingContext);
  return (
    <OnboardingContext.Provider
      value={{
        ...defaults,
        setPassword: (password: string) =>
          setSteps((prev) => [...prev, `password:${password}`]),
        next: () => setSteps((prev) => [...prev, "next"]),
      }}
    >
      <OnboardingSetPassword />
      <output>{steps.join(",")}</output>
    </OnboardingContext.Provider>
  );
}

// Records a dashboard context call with the helper calls.
function record(name: string, params: unknown[]) {
  const state = window as Window & {
    __uiHelperCalls?: { name: string; params: unknown[] }[];
  };
  (state.__uiHelperCalls ??= []).push({ name, params });
}

// A dashboard page with a synthetic account, its dialogs and toasts.
function dashboardFixture(page: ReactNode, verified: boolean, path = "/") {
  return function DashboardFixture() {
    const dashboard = React.useContext(DashboardContext);
    return (
      <MemoryRouter initialEntries={[path]}>
        <DashboardContext.Provider
          value={{
            ...dashboard,
            account: {
              ...InitialAccountInfoRes,
              email: "person@example.test",
              phone: "+15550000000",
              is_verified: verified,
            },
            update: async (...params: unknown[]) =>
              record("dashboard.update", params),
          }}
        >
          {/* Before the page, as in the app where pages load later, so a
              dialog a page opens on mount is shown. */}
          <Popup />
          {page}
          <ToastContainer />
        </DashboardContext.Provider>
      </MemoryRouter>
    );
  };
}

// The Profile page with the dashboard's unanswered count, as dashboard.tsx
// refreshes it after a save.
function ProfileFixture() {
  const dashboard = React.useContext(DashboardContext);
  const [profileLeft, setProfileLeft] = useState<number>();
  const refreshProfile = useCallback(async () => {
    setProfileLeft(countUnanswered(await helper("user").getAdditionalInfo()));
  }, []);
  useEffect(() => {
    refreshProfile().then();
  }, [refreshProfile]);
  return (
    <DashboardContext.Provider
      value={{ ...dashboard, profileLeft, refreshProfile }}
    >
      <Profile />
      <ToastContainer />
    </DashboardContext.Provider>
  );
}

// The whole onboarding page, as the dashboard shows it.
function OnboardingFixture() {
  return (
    <ThemeProvider>
      <Popup />
      <Onboarding />
      <ToastContainer />
    </ThemeProvider>
  );
}

// An extension page that renders itself into its own element on import.
function entryFixture(id: string, load: () => Promise<unknown>) {
  return function EntryFixture() {
    useEffect(() => {
      load().then();
    }, []);
    return <div id={id} />;
  };
}

// One fixture per URL hash; the empty hash is the verification fixture.
const fixtures: Record<string, () => ReactNode> = {
  "": VerifyFixture,
  "#restore": RestoreFixture,
  "#data": DataFixture,
  "#set-password": SetPasswordFixture,
  "#withdraw": dashboardFixture(<Earnings />, true),
  "#withdraw-unverified": dashboardFixture(<Earnings />, false),
  "#settings": dashboardFixture(<Settings />, false),
  "#profile": ProfileFixture,
  "#onboarding": OnboardingFixture,
  "#upgrade": dashboardFixture(<UpgradeToV3 />, false),
  "#gift-card": dashboardFixture(<Earnings />, true, "/?tab=gift-card"),
  "#popup": entryFixture("popup", () => import("@/ui/pages/popup")),
  "#new-tab": entryFixture("newTab", () => import("@/ui/pages/new-tab")),
};

const Fixture = fixtures[window.location.hash];
if (!Fixture) throw new Error(`Unknown UI fixture: ${window.location.hash}`);

// Same style order as the app's page roots, so CSS modules override MUI.
createRoot(document.getElementById("root")!).render(
  <StyledEngineProvider injectFirst>
    <Fixture />
  </StyledEngineProvider>,
);
