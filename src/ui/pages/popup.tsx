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

// The six places the popup opens (ADR 0012), each with a brand-tone icon.
const PLACES = [
  {
    text: "Wallet",
    path: INTERNAL_PATHS.earnings,
    icon: <WalletIcon />,
    tone: "mint",
  },
  {
    text: "Earn more",
    path: INTERNAL_PATHS.earnMore,
    icon: <CoinsIcon />,
    tone: "lilac",
  },
  {
    text: "Donations",
    path: INTERNAL_PATHS.donation,
    icon: <DonateIcon />,
    tone: "yellow",
  },
  {
    text: "Your data",
    path: INTERNAL_PATHS.data,
    icon: <DataIcon />,
    tone: "lime",
  },
  {
    text: "Account",
    path: INTERNAL_PATHS.settings,
    icon: <AccountIcon />,
    tone: "lilac",
  },
  {
    text: "Help",
    path: INTERNAL_PATHS.help,
    icon: <QuestionIcon />,
    tone: "mint",
  },
] as const;

function App() {
  const { balance, balanceInUSD } = useAccountBalance();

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
      </header>

      <section
        className={clsx(styles.card, styles.balance)}
        aria-label={"Balance"}
      >
        <p className={"small bold"}>Balance</p>
        <p className={styles.figure}>
          {Number.isNaN(balance) ? "–" : balance} <small>SWASH</small>
        </p>
        {Number.isNaN(balanceInUSD) ? null : (
          <p className={"small"}>about ${balanceInUSD}</p>
        )}
      </section>

      <section className={clsx(styles.card, styles.status)}>
        <label htmlFor={"popup-active"} className={styles.statusText}>
          <span className={styles.statusTitle}>
            {active === false ? "Swash is off" : "Swash is on"}
          </span>
          <span className={styles.statusNote}>
            {active === false
              ? "Turn on to start earning"
              : "Collecting as you browse"}
          </span>
        </label>
        <Switch
          size={"small"}
          id={"popup-active"}
          checked={!!active}
          onChange={(e) => onActiveChange(e.target.checked)}
        />
      </section>

      <nav aria-label={"Open Swash"}>
        <ul className={styles.places}>
          {PLACES.map((place) => (
            <li key={place.text}>
              <button
                type={"button"}
                className={styles.place}
                onClick={() => showPageOnTab(getExtensionURL(place.path))}
              >
                <span
                  className={clsx(styles.icon, styles[place.tone])}
                  aria-hidden={true}
                >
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
