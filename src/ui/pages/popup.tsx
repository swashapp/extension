import clsx from "clsx";
import { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import browser from "webextension-polyfill";

import { helper } from "@/helper";
import { INTERNAL_PATHS } from "@/paths";
import { Any } from "@/types/any.type";
import { DisplayAds } from "@/ui/components/display-ads/display-ads";
import { OfferPicture, Reward } from "@/ui/components/offers/offer-parts";
import { WaitingProgressBar } from "@/ui/components/progress/waiting-progress";
import { Skeleton } from "@/ui/components/skeleton/skeleton";
import { SwashLogo } from "@/ui/components/swash-logo/swash-logo";
import { Switch } from "@/ui/components/switch/switch";
import { ToastContainer } from "@/ui/components/toast/toast-container";
import { DarkModeToggle } from "@/ui/components/toggle/dark-mode-toggle";
import { ThemeProvider } from "@/ui/context/theme.context";
import { useAccountBalance } from "@/ui/hooks/use-account-balance";
import { useActive } from "@/ui/hooks/use-active";
import { useBan } from "@/ui/hooks/use-ban";
import { useCountUp } from "@/ui/hooks/use-count-up";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";
import { useOffers } from "@/ui/hooks/use-offers";
import { getExtensionURL } from "@/utils/browser.util";
import { formatFigure } from "@/utils/string.util";
import NextIcon from "~/images/icons/arrow-1.svg?react";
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

// The popup (ADR 0015): Wallet and Earn more lead as two large tiles, the
// other places follow as small tiles, and Help sits in the header.
const PLACES = [
  { text: "Donations", path: INTERNAL_PATHS.donation, icon: <DonateIcon /> },
  { text: "Your data", path: INTERNAL_PATHS.data, icon: <DataIcon /> },
  { text: "Account", path: INTERNAL_PATHS.settings, icon: <AccountIcon /> },
] as const;

// Only the figure re-renders while it counts up, not the whole popup.
function CountUp({ value }: { value: number }) {
  return <>{useCountUp(value)}</>;
}

function App() {
  const { balance, balanceInUSD } = useAccountBalance();
  // One offer under the large tiles (ADR 0043); unchanged when none load.
  // A banned person gets the ban line instead, and no offer to chase.
  const ban = useBan();
  const offers = useOffers();
  const pick = !ban && offers.status === "ready" ? offers.pick : undefined;

  const [isReady, setIsReady] = useState<boolean>(false);
  const [active, setActive] = useActive(isReady);

  const showPageOnTab = useCallback(async (url: string) => {
    await browser.windows.getAll({
      populate: true,
      windowTypes: ["normal"],
    });
    browser.tabs.create({ url, active: true }).then(() => {
      window.close();
    });
  }, []);

  const { safeRun } = useErrorHandler();
  const onActiveChange = useCallback(
    (checked: boolean) =>
      safeRun(async () => {
        // The consent text does not fit here, so the dashboard asks (ADR 0055).
        if (checked)
          return showPageOnTab(
            `${getExtensionURL(INTERNAL_PATHS.data)}?turn-on`,
          );
        await helper("coordinator").set("isActive", false);
        setActive(false);
      }),
    [safeRun, setActive, showPageOnTab],
  );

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
          "flex col center gap24 rise-enter",
          styles.container,
          styles.loading,
        )}
      >
        <WaitingProgressBar showText={false} />
        <p className={"text-center"}>Please complete your pending flow</p>
      </div>
    );
  return (
    <div className={clsx("rise-enter", styles.container)}>
      <header className={styles.head}>
        <SwashLogo className={styles.logo} />
        <div className={styles.tools}>
          <button
            type={"button"}
            className={styles.help}
            aria-label={"Help"}
            onClick={() => showPageOnTab(getExtensionURL(INTERNAL_PATHS.help))}
          >
            <QuestionIcon aria-hidden={true} />
          </button>
          <DarkModeToggle />
        </div>
      </header>

      <nav aria-label={"Open Swash"} className={"flex col gap8"}>
        {ban ? (
          // The offer line's size, on top; Wallet shows the full notice
          // and "Contact support".
          <button
            type={"button"}
            className={styles.banned}
            onClick={() =>
              showPageOnTab(getExtensionURL(INTERNAL_PATHS.earnings))
            }
          >
            <span className={styles.bannedMark} aria-hidden={true}>
              <svg viewBox={"0 0 24 24"}>
                <circle cx={12} cy={12} r={9} />
                <path d={"M5.6 5.6l12.8 12.8"} />
              </svg>
            </span>
            <span className={styles.offerName}>
              {ban === "device"
                ? "This device is banned"
                : "Your account is banned"}
            </span>
            <NextIcon
              className={clsx("rotate90", styles.chevron)}
              aria-hidden={true}
            />
          </button>
        ) : null}
        <div className={styles.heroes}>
          <button
            type={"button"}
            className={clsx(styles.hero, styles.mint)}
            onClick={() =>
              showPageOnTab(getExtensionURL(INTERNAL_PATHS.earnings))
            }
          >
            <span className={styles.heroIcon} aria-hidden={true}>
              <WalletIcon />
            </span>
            <span className={styles.heroText}>
              <span className={styles.heroName}>Wallet</span>
              <span className={styles.figure}>
                {Number.isNaN(balance) ? "–" : <CountUp value={balance} />}
              </span>
              <span className={styles.heroNote}>
                {pick?.goal ? (
                  <>{formatFigure(pick.goal.gap.toFixed(2))} SWASH to go</>
                ) : (
                  <>
                    SWASH
                    {Number.isNaN(balanceInUSD) ? null : (
                      <> · about ${balanceInUSD}</>
                    )}
                  </>
                )}
              </span>
            </span>
          </button>
          <button
            type={"button"}
            className={clsx(styles.hero, styles.lilac)}
            onClick={() =>
              showPageOnTab(getExtensionURL(INTERNAL_PATHS.earnMore))
            }
          >
            <span className={styles.heroIcon} aria-hidden={true}>
              <CoinsIcon />
            </span>
            <span className={styles.heroText}>
              <span className={styles.heroName}>Earn more</span>
              <span className={styles.heroNote}>Ads and invites</span>
            </span>
          </button>
        </div>
        {pick ? (
          <button
            type={"button"}
            className={styles.offer}
            onClick={() =>
              offers.openOffer(pick.offer).then((opened) => {
                if (opened) window.close();
              })
            }
          >
            <OfferPicture offer={pick.offer} className={styles.offerPicture} />
            <span className={styles.offerName}>{pick.offer.offerName}</span>
            <Reward offer={pick.offer} className={styles.offerReward} />
            <NextIcon
              className={clsx("rotate90", styles.chevron)}
              aria-hidden={true}
            />
          </button>
        ) : !ban && offers.status === "loading" ? (
          // The offer line's size, so the tiles stay put when it loads.
          <div className={clsx(styles.offer, styles.offerLoading)}>
            <Skeleton width={"1.75rem"} height={"1.75rem"} />
            <Skeleton width={"70%"} height={"0.8125rem"} />
            <Skeleton width={"3.5rem"} height={"1.5rem"} />
          </div>
        ) : null}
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

      <div className={styles.status}>
        <label htmlFor={"popup-active"} className={styles.statusText}>
          <span
            className={clsx(styles.dot, { [styles.off]: !active })}
            aria-hidden={true}
          />
          <span className={styles.statusTitle}>
            {active === undefined
              ? null
              : active
                ? "Swash is on"
                : "Swash is off"}
          </span>
        </label>
        <Switch
          size={"small"}
          id={"popup-active"}
          checked={!!active}
          disabled={active === undefined}
          onChange={(e) => onActiveChange(e.target.checked)}
        />
      </div>

      <div className={styles.ad}>
        <DisplayAds width={320} height={100} />
      </div>
    </div>
  );
}

const container = document.getElementById("popup");
const root = createRoot(container!);
root.render(
  <ThemeProvider>
    <App />
    <ToastContainer />
  </ThemeProvider>,
);
