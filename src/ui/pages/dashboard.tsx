import clsx from "clsx";
import {
  ReactNode,
  useCallback,
  useEffect,
  lazy,
  Suspense,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import {
  HashRouter as Router,
  Navigate,
  NavigationType,
  Route,
  Routes,
  UNSAFE_LocationContext as LocationContext,
  useLocation,
  useNavigate,
  useNavigationType,
} from "react-router-dom";

import { InitialAccountInfoRes } from "@/core/data/initial-account";
import { AppStages } from "@/enums/app.enum";
import { helper } from "@/helper";
import { DASHBOARD_PATHS } from "@/paths";
import { Any } from "@/types/any.type";
import { AccountInfoRes } from "@/types/api/account.type";
import {
  BannedNotice,
  onBanReported,
} from "@/ui/components/banned-notice/banned-notice";
import { ConnectionNotice } from "@/ui/components/connection-notice/connection-notice";
import { askForConsent } from "@/ui/components/consent/consent";
import { askForSiteAccess } from "@/ui/components/grant-permission/grant-permission-alert";
import { OffNotice } from "@/ui/components/off-notice/off-notice";
import { Popup } from "@/ui/components/popup/popup";
import { SectionTitle } from "@/ui/components/section-title/section-title";
import { TabBar } from "@/ui/components/tab-bar/tab-bar";
import { ToastContainer } from "@/ui/components/toast/toast-container";
import { TopBar } from "@/ui/components/top-bar/top-bar";
import { DashboardContext } from "@/ui/context/dashboard.context";
import { ThemeProvider } from "@/ui/context/theme.context";
import {
  preloadPages,
  SidebarLinks,
  SidebarMigrationLinks,
} from "@/ui/data/sidebar-links";
import {
  BalanceProvider,
  useAccountBalance,
} from "@/ui/hooks/use-account-balance";
import { useActive } from "@/ui/hooks/use-active";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";
import { BanKind, banKindOf, StoredBan } from "@/utils/ban.util";
import {
  clearConnectionProblem,
  ConnectionProblem,
  connectionProblemOf,
  onConnectionProblem,
  showConnectionProblem,
} from "@/utils/connection.util";
import { countUnanswered } from "@/utils/profile.util";

import styles from "./dashboard.module.css";

import "../styles/main.css";
import "../styles/common.css";
import "../styles/devices.css";

// Onboarding loads only for people who are signing up or logging in.
const Onboarding = lazy(() =>
  import("@/ui/pages/onboarding").then((module) => ({
    default: module.Onboarding,
  })),
);

declare global {
  interface Window {
    helper: Any;
  }
}
window.helper = helper;

function App(): ReactNode {
  const { safeRun } = useErrorHandler();
  const navigate = useNavigate();
  const location = useLocation();

  const [account, setAccount] = useState<AccountInfoRes>(InitialAccountInfoRes);
  const [stage, setStage] = useState<AppStages>(AppStages.INITIAL);
  const [active, setActiveState] = useActive(stage === AppStages.READY);
  const [profileLeft, setProfileLeft] = useState<number>();
  const [banned, setBanned] = useState<BanKind>();
  const [connection, setConnection] = useState<ConnectionProblem>();
  const [retrying, setRetrying] = useState(false);
  // Bumped after a recovered connection, so the open page loads again.
  const [reloads, setReloads] = useState(0);

  // `navigate` changes on every page change; keep it in a ref so `update`
  // (stage and account details) runs once at start, not on each page.
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  const update = useCallback(
    async (path?: string): Promise<ConnectionProblem | undefined> => {
      return safeRun(async () => {
        const stage = (await helper("coordinator").get("stage")) as AppStages;
        let failure: unknown;
        let problem: ConnectionProblem | undefined;
        if (stage === AppStages.READY) {
          // A ban the service reported on any call is remembered by the
          // background until that call succeeds again (ADR 0034), so the
          // notice survives a refresh. Read it after the account call, which
          // can store or clear it.
          const storedBan = async () =>
            (
              (await helper("cache")
                .getData("ban")
                .catch(() => undefined)) as StoredBan | undefined
            )?.kind;
          try {
            const details = await helper("user").getAccountDetails();
            setAccount(details);
            setBanned(details.is_blocked ? "account" : await storedBan());
          } catch (error) {
            const kind = banKindOf(error);
            problem = kind ? undefined : connectionProblemOf(error);
            // Any other error shows as a toast, after the pages are up.
            if (!kind && !problem) failure = error;
            // Without the service the UID still shows: the last saved
            // details, and the wallet address, which is known locally.
            const saved = (await helper("cache")
              .getData("account")
              .catch(() => undefined)) as Partial<AccountInfoRes> | undefined;
            const wallet =
              saved?.wallet ||
              ((await helper("wallet")
                .getAddress()
                .catch(() => "")) as string);
            setAccount({ ...InitialAccountInfoRes, ...saved, wallet });
            setBanned(kind ?? (await storedBan()));
          }
        }
        // Set the stage even after an error: routes wait for it, so pages
        // would otherwise stay blank. A failed account call counts toward
        // the connection notice like any request (connection.util.ts).
        setStage(stage);
        if (path) navigateRef.current(path);
        if (failure) throw failure;
        return problem;
      });
    },
    [safeRun],
  );

  useEffect(() => {
    update().then();
  }, [update]);

  const { updateBalance } = useAccountBalance();

  // Once the first page is up, fetch the other pages' code in idle time.
  useEffect(() => {
    if (stage !== AppStages.READY) return;
    const idle =
      window.requestIdleCallback ??
      ((run: () => void) => setTimeout(run, 1500));
    idle(() => preloadPages());
  }, [stage]);

  // The shared balance loads once the app is ready.
  useEffect(() => {
    if (stage === AppStages.READY) updateBalance();
  }, [stage, updateBalance]);

  const refreshProfile = useCallback(async () => {
    await safeRun(async () => {
      setProfileLeft(countUnanswered(await helper("user").getAdditionalInfo()));
    });
  }, [safeRun]);

  useEffect(() => {
    if (stage === AppStages.READY) refreshProfile().then();
  }, [refreshProfile, stage]);

  // Try the service again; once it answers, reload the open page's data.
  const retry = useCallback(async () => {
    setRetrying(true);
    const problem = await update();
    setRetrying(false);
    // Cached answers can succeed offline, so stay put until back online.
    if (problem || navigator.onLine === false) return;
    clearConnectionProblem();
    setReloads((count) => count + 1);
    updateBalance();
    refreshProfile().then();
  }, [update, updateBalance, refreshProfile]);

  // A ban refused on any page shows the banned notice at once; the account
  // call may still be answered from cache (ADR 0033).
  useEffect(() => {
    if (stage !== AppStages.READY) return;
    return onBanReported(setBanned);
  }, [stage]);

  // The notice shows after five failed requests in a row from any page
  // (connection.util.ts), but only where it can show: not in onboarding or
  // for a ban. Going offline shows it at once, even when no request fails,
  // because many answers come from the background's cache.
  useEffect(() => {
    if (stage !== AppStages.READY || banned) return;
    const offline = () => showConnectionProblem("offline");
    if (navigator.onLine === false) offline();
    window.addEventListener("offline", offline);
    const unsubscribe = onConnectionProblem(setConnection);
    return () => {
      window.removeEventListener("offline", offline);
      unsubscribe();
    };
  }, [stage, banned]);

  useEffect(() => {
    if (!connection) return;
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [connection, retry]);

  const setActive = useCallback(
    async (value: boolean) => {
      // Turning Swash on always asks first; the answer sets it (ADR 0055).
      if (value) {
        const accepted = await askForConsent();
        setActiveState(accepted);
        if (accepted) await safeRun(() => askForSiteAccess());
        return;
      }
      await safeRun(async () => {
        await helper("coordinator").set("isActive", false);
        setActiveState(false);
      });
    },
    [safeRun, setActiveState],
  );

  // A stable value, so pages that read the context re-render only when one
  // of these changes.
  const context = useMemo(
    () => ({ account, update, active, setActive, profileLeft, refreshProfile }),
    [account, update, active, setActive, profileLeft, refreshProfile],
  );

  return (
    <div
      className={clsx(
        "flex row nowrap relative bg-lightest-grey",
        styles.container,
      )}
    >
      <DashboardContext.Provider value={context}>
        {stage === AppStages.ONBOARDING ? (
          <Routes>
            <Route
              path={DASHBOARD_PATHS.onboarding}
              element={
                <Suspense fallback={null}>
                  <Onboarding />
                </Suspense>
              }
            />
            <Route
              path={"*"}
              element={<Navigate to={DASHBOARD_PATHS.onboarding} replace />}
            />
          </Routes>
        ) : (
          <>
            <div className={clsx("flex col border-box", styles.page)}>
              <TopBar key={stage} />
              {/* App-wide notices share one place, above the page title, one
                  at a time: banned, then connection, then Swash is off. */}
              {stage === AppStages.READY && banned ? (
                <BannedNotice kind={banned} />
              ) : null}
              {stage === AppStages.READY && !banned && connection ? (
                <ConnectionNotice
                  problem={connection}
                  retrying={retrying}
                  onRetry={retry}
                />
              ) : null}
              {stage === AppStages.READY &&
              !banned &&
              !connection &&
              active === false &&
              location.pathname !== DASHBOARD_PATHS.data ? (
                <OffNotice />
              ) : null}
              {stage === AppStages.READY ? <SectionTitle /> : null}
              <main className={clsx("relative", styles.content)}>
                {/* Routes wait for the stage, so an early redirect cannot
                    send an onboarding or upgrade address to Wallet. */}
                {stage === AppStages.INITIAL ? null : (
                  <Suspense fallback={null}>
                    <div key={`${location.pathname}:${reloads}`}>
                      <Routes>
                        {(stage === AppStages.MIGRATING
                          ? SidebarMigrationLinks
                          : SidebarLinks
                        ).map((link) => (
                          <Route
                            key={link.title}
                            path={link.route}
                            element={<link.component />}
                          />
                        ))}
                        <Route
                          path={"*"}
                          element={
                            <Navigate to={DASHBOARD_PATHS.earnings} replace />
                          }
                        />
                      </Routes>
                    </div>
                  </Suspense>
                )}
              </main>
            </div>
            <TabBar />
          </>
        )}
      </DashboardContext.Provider>
    </div>
  );
}

// Page changes cross-fade with the top bar and dock held still (ADR 0042,
// common.css). The app below sees a new address only inside a view
// transition, so the browser captures the old page first. Tabs within a page
// (`?tab=`), redirects, reduced motion and browsers without view transitions
// switch at once.
function PageTransition({ children }: { children: ReactNode }): ReactNode {
  const location = useLocation();
  const navigationType = useNavigationType();
  const [shown, setShown] = useState({ location, navigationType });

  useLayoutEffect(() => {
    if (location === shown.location) return;
    const next = { location, navigationType };
    const doc = document as Document & {
      startViewTransition?: (update: () => void) => unknown;
    };
    if (
      location.pathname === shown.location.pathname ||
      navigationType === NavigationType.Replace ||
      !doc.startViewTransition ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      setShown(next);
    else doc.startViewTransition(() => flushSync(() => setShown(next)));
  }, [location, navigationType, shown.location]);

  return (
    <LocationContext.Provider value={shown}>
      {children}
    </LocationContext.Provider>
  );
}

const container = document.getElementById("dashboard");
const root = createRoot(container!);
root.render(
  <Router>
    <ThemeProvider>
      <BalanceProvider>
        <PageTransition>
          <App />
        </PageTransition>
        <Popup />
      </BalanceProvider>
      <ToastContainer />
    </ThemeProvider>
  </Router>,
);
