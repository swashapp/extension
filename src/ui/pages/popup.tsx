import { StyledEngineProvider } from "@mui/material";
import clsx from "clsx";
import { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import browser from "webextension-polyfill";

import { helper } from "@/helper";
import { INTERNAL_PATHS } from "@/paths";
import { Any } from "@/types/any.type";
import { DisplayAds } from "@/ui/components/display-ads/display-ads";
import { WaitingProgressBar } from "@/ui/components/progress/waiting-progress";
import { SwashLogo } from "@/ui/components/swash-logo/swash-logo";
import { Switch } from "@/ui/components/switch/switch";
import { ThemeProvider } from "@/ui/context/theme.context";
import { useAccountBalance } from "@/ui/hooks/use-account-balance";
import { useCountUp } from "@/ui/hooks/use-count-up";
import { getExtensionURL } from "@/utils/browser.util";
import CoinsIcon from "~/images/icons/coins.svg?react";
import DonateIcon from "~/images/icons/heart.svg?react";
import AccountIcon from "~/images/icons/id.svg?react";
import QuestionIcon from "~/images/icons/question.svg?react";
import DataIcon from "~/images/icons/shield.svg?react";
import WalletIcon from "~/images/icons/wallet.svg?react";

import styles from "./popup.module.css";

import "../styles/main.css";
import "../styles/common.css";
import "../styles/devices.css";

declare global {
  interface Window {
    helper: Any;
  }
}
window.helper = helper;

// The five places the popup opens (ADR 0012), named as in the tab bar on
// phones. Help sits in the header.
const PLACES = [
  { text: "Wallet", path: INTERNAL_PATHS.earnings, icon: <WalletIcon /> },
  { text: "Earn", path: INTERNAL_PATHS.earnMore, icon: <CoinsIcon /> },
  { text: "Donate", path: INTERNAL_PATHS.donation, icon: <DonateIcon /> },
  { text: "Data", path: INTERNAL_PATHS.data, icon: <DataIcon /> },
  { text: "Account", path: INTERNAL_PATHS.settings, icon: <AccountIcon /> },
] as const;

function App() {
  const { balance, balanceInUSD } = useAccountBalance();
  const shownBalance = useCountUp(balance);

  const [isReady, setIsReady] = useState<boolean>(false);
  const [active, setActive] = useState<boolean>();

  useEffect(() => {
    if (!isReady) return;
    helper("coordinator")
      .get("isActive")
      .then((value) => setActive(value as boolean));
  }, [isReady]);

  const onActiveChange = useCallback(async (checked: boolean) => {
    await helper("coordinator").set("isActive", checked);
    setActive(checked);
  }, []);

  const showPageOnTab = useCallback(async (url: string) => {
    await browser.windows.getAll({
      populate: true,
      windowTypes: ["normal"],
    });
    browser.tabs.create({ url, active: true }).then(() => {
      window.close();
    });
  }, []);

  useEffect(() => {
    let retryCount = 0;
    const maxRetries = 30;

    const checkOnboarding = async () => {
      try {
        const isReady = await helper("coordinator").isReady();
        if (!isReady) await helper("coordinator").openPendingFlow();
        setIsReady(isReady);
      } catch (error) {
        if (retryCount < maxRetries) {
          retryCount++;
          setTimeout(() => {
            checkOnboarding();
          }, 100);
        } else {
          console.error("Max retries reached. Stopping further attempts.");
        }
      }
    };

    checkOnboarding().then();
  }, [showPageOnTab]);

  if (!isReady)
    return (
      <div
        className={clsx(
          "flex col center gap24",
          styles.container,
          styles.loading,
        )}
      >
        <WaitingProgressBar showText={false} />
        <p className={"text-center"}>Please complete your pending flow</p>
      </div>
    );
  return (
    <div className={styles.container}>
      <header className={styles.head}>
        <SwashLogo className={styles.logo} />
        <button
          type={"button"}
          className={styles.help}
          aria-label={"Help"}
          onClick={() => showPageOnTab(getExtensionURL(INTERNAL_PATHS.help))}
        >
          <QuestionIcon aria-hidden={true} />
        </button>
      </header>

      <section
        className={clsx(styles.card, styles.balance)}
        aria-label={"Balance"}
      >
        <p className={"small bold"}>Balance</p>
        <p className={styles.figure}>
          {Number.isNaN(balance) ? "–" : shownBalance} <small>SWASH</small>
        </p>
        {Number.isNaN(balanceInUSD) ? null : (
          <p className={"small"}>about ${balanceInUSD}</p>
        )}
        <div className={styles.status}>
          <label htmlFor={"popup-active"} className={styles.statusText}>
            <span
              className={clsx(styles.dot, { [styles.off]: active === false })}
              aria-hidden={true}
            />
            <span className={styles.statusTitle}>
              {active === false ? "Swash is off" : "Swash is on"}
            </span>
          </label>
          <Switch
            size={"small"}
            id={"popup-active"}
            checked={!!active}
            onChange={(e) => onActiveChange(e.target.checked)}
          />
        </div>
      </section>

      <nav aria-label={"Open Swash"} className={styles.card}>
        <ul className={styles.places}>
          {PLACES.map((place) => (
            <li key={place.text}>
              <button
                type={"button"}
                className={styles.place}
                onClick={() => showPageOnTab(getExtensionURL(place.path))}
              >
                <span className={styles.icon} aria-hidden={true}>
                  {place.icon}
                </span>
                <span className={styles.name}>{place.text}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className={styles.ad}>
        <DisplayAds width={320} height={100} />
      </div>
    </div>
  );
}

const container = document.getElementById("popup");
const root = createRoot(container!);
root.render(
  <StyledEngineProvider injectFirst>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StyledEngineProvider>,
);
