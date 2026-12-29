import clsx from "clsx";
import {
  DragEvent,
  KeyboardEvent,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

import { SystemMessage } from "@/enums/message.enum";
import { helper } from "@/helper";
import { INTERNAL_PATHS } from "@/paths";
import { Any } from "@/types/any.type";
import { ImageRecord } from "@/types/image.type";
import {
  NewTabDateTime,
  NewTabSearchEngine,
  NewTabSite,
} from "@/types/new-tab.type";
import { NewTabPreferences } from "@/types/storage/preferences.type";
import { openDialog } from "@/ui/components/dialog/dialog";
import { DisplayAds } from "@/ui/components/display-ads/display-ads";
import { ADD_SITE_TITLE, AddSite } from "@/ui/components/new-tab/add-site";
import {
  CustomizePanel,
  NewTabShow,
  SCENE_BACKGROUNDS,
} from "@/ui/components/new-tab/customization";
import { Scene, sceneColours, minutesOf } from "@/ui/components/new-tab/scene";
import { closePopup, Popup } from "@/ui/components/popup/popup";
import { ToastContainer } from "@/ui/components/toast/toast-container";
import { toastMessage } from "@/ui/components/toast/toast-message";
import { ThemeProvider, useTheme } from "@/ui/context/theme.context";
import { useAccountBalance } from "@/ui/hooks/use-account-balance";
import { useActive } from "@/ui/hooks/use-active";
import { useBan } from "@/ui/hooks/use-ban";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";
import { openInTab } from "@/utils/browser.util";
import { moveId, moveSite } from "@/utils/new-tab.util";
import { formatFigure } from "@/utils/string.util";
import MoonIcon from "~/images/icons/moon.svg?react";
import PlusIcon from "~/images/icons/plus.svg?react";
import SunIcon from "~/images/icons/sun.svg?react";
import SwashMark from "~/images/icons/swash.svg?react";

import styles from "./new-tab.module.css";

import "../styles/main.css";
import "../styles/common.css";
import "../styles/devices.css";

declare global {
  interface Window {
    helper: Any;
  }
}
window.helper = helper;

const MAX_RETRIES = 5;

// Site icons fill a 56 px square, so ask the favicon service for a larger
// size than the stored 64 px link (ADR 0012).
function sharpIcon(logo: string): string {
  return logo.replace(/([?&]sz=)64\b/, "$1128");
}

// Remote site icons are kept in this page's local storage for a week, so a
// refresh shows them at once instead of asking the favicon service again.
const ICONS = "newTabIcons";
const ICON_TTL = 7 * 24 * 60 * 60 * 1000;
type IconCache = Record<string, { data: string; at: number }>;

function readIcons(): IconCache {
  try {
    return JSON.parse(localStorage.getItem(ICONS) || "{}") as IconCache;
  } catch {
    return {};
  }
}

function cachedIcon(src: string): string | undefined {
  if (!/^https?:/.test(src)) return src;
  const hit = readIcons()[src];
  return hit && Date.now() - hit.at < ICON_TTL ? hit.data : undefined;
}

function saveIcon(src: string, data: string) {
  try {
    const now = Date.now();
    const icons = Object.fromEntries(
      Object.entries(readIcons()).filter(([, hit]) => now - hit.at < ICON_TTL),
    );
    icons[src] = { data, at: now };
    localStorage.setItem(ICONS, JSON.stringify(icons));
  } catch {
    // Storage is full or blocked; the icon then loads on each visit.
  }
}

function SiteIcon({ src }: { src: string }): ReactNode {
  const [shown, setShown] = useState<string | undefined>(() => cachedIcon(src));

  useEffect(() => {
    const hit = cachedIcon(src);
    if (hit) {
      setShown(hit);
      return;
    }
    let live = true;
    fetch(src)
      .then((response) =>
        response.ok ? response.blob() : Promise.reject(response.status),
      )
      .then(
        (blob) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          }),
      )
      .then((data) => {
        saveIcon(src, data);
        if (live) setShown(data);
      })
      .catch(() => {
        // Fall back to a plain image request.
        if (live) setShown(src);
      });
    return () => {
      live = false;
    };
  }, [src]);

  // Not draggable itself, so a drag takes the whole shortcut.
  return shown ? <img src={shown} alt={""} draggable={false} /> : null;
}

// A small JPEG copy of the last photo shown, for the Photo tile in
// Customize. It lives in this page's local storage, about 10 KB.
const PHOTO_THUMB = "newTabPhotoThumb";

function readPhotoThumb(): string | undefined {
  try {
    return localStorage.getItem(PHOTO_THUMB) || undefined;
  } catch {
    return undefined;
  }
}

function savePhotoThumb(source: string, done: (thumb: string) => void) {
  const img = new Image();
  img.onload = () => {
    const [w, h] = [192, 120];
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const context = canvas.getContext("2d");
    if (!context) return;
    const scale = Math.max(w / img.width, h / img.height);
    const [dw, dh] = [img.width * scale, img.height * scale];
    context.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    try {
      const thumb = canvas.toDataURL("image/jpeg", 0.7);
      localStorage.setItem(PHOTO_THUMB, thumb);
      done(thumb);
    } catch {
      // Storage is full or blocked; the tile keeps its placeholder.
    }
  };
  img.src = source;
}

// The illustrated scene follows the time of day (ADR 0011).
type Period = "morning" | "afternoon" | "evening" | "night";

function periodOf(date: Date): Period {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

function greeting(date: Date): string {
  const period = periodOf(date);
  return period === "night" ? "Good night" : `Good ${period}`;
}

function DateTimeDisplay({ datetime }: { datetime?: NewTabDateTime }) {
  const [now, setNow] = useState<Date>(new Date());
  // Start with the default (24-hour, no seconds) so the clock does not
  // change shape when the saved setting arrives.
  const [timeFormat, setTimeFormat] = useState<Intl.DateTimeFormatOptions>({
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  useEffect(() => {
    // Until the setting loads, keep the default; the browser's own default
    // can be 12-hour and flashed "AM" before the setting arrived.
    if (!datetime) return;
    const format: Intl.DateTimeFormatOptions = {
      hour: "2-digit",
      minute: "2-digit",
      // h23 writes midnight as 00:00; h24 would show 24:00.
      hourCycle: datetime.h24 ? "h23" : "h12",
    };
    if (datetime.seconds) format.second = "2-digit";

    setTimeFormat(format);

    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, [datetime]);

  return (
    <div className={styles.clock}>
      <p className={styles.greeting}>{greeting(now)}</p>
      {/* Hidden until the setting loads, so the time never changes shape. */}
      <p className={clsx(styles.time, { [styles.waiting]: !datetime })}>
        {now.toLocaleTimeString([], timeFormat)}
      </p>
      <p className={styles.date}>
        {now.toLocaleDateString([], {
          weekday: "long",
          day: "2-digit",
          month: "long",
        })}
      </p>
    </div>
  );
}

function App(): ReactNode {
  const { safeRun } = useErrorHandler();
  const retryCountRef = useRef(0);

  const [ads] = useState<"full" | "partial" | "none">("none");

  const [background, setBackground] = useState<string>("");
  const [image, setImage] = useState<ImageRecord>();
  const [photoThumb, setPhotoThumb] = useState<string | undefined>(
    readPhotoThumb,
  );
  const [searchEngine, setSearchEngine] = useState<NewTabSearchEngine>();
  const [sites, setSites] = useState<Record<number, NewTabSite>>({});
  // The shortcut being dragged and the one whose place it would take.
  const [drag, setDrag] = useState<{ from: number; to: number }>();
  const [datetime, setDatetime] = useState<NewTabDateTime>();
  const [customizing, setCustomizing] = useState(false);
  // Which parts show is a per-device choice kept in this page's storage.
  const [show, setShow] = useState<NewTabShow>(() => {
    try {
      return {
        clock: true,
        search: true,
        shortcuts: true,
        status: true,
        ...JSON.parse(localStorage.getItem("newTabShow") || "{}"),
      };
    } catch {
      return { clock: true, search: true, shortcuts: true, status: true };
    }
  });
  const onShowChange = useCallback((next: NewTabShow) => {
    setShow(next);
    try {
      localStorage.setItem("newTabShow", JSON.stringify(next));
    } catch {
      // Storage can be blocked; the choice then lasts for this visit.
    }
  }, []);
  const [active] = useActive();
  const [now, setNow] = useState<Date>(new Date());
  const { theme, toggleTheme } = useTheme();
  const { balance } = useAccountBalance();
  const ban = useBan();

  // The scene moves with the clock, once a minute, and catches up at once
  // when the tab is shown again (hidden or frozen tabs skip timers).
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 60000);
    const onShow = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("focus", tick);
    window.addEventListener("pageshow", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("focus", tick);
      window.removeEventListener("pageshow", tick);
    };
  }, []);

  const onBackgroundChange = useCallback(
    (background: string) => {
      safeRun(async () => {
        await helper("preferences").setNewTabBackground(background);
        setBackground(background);
      });
    },
    [safeRun],
  );

  const onSearchEngineChange = useCallback(
    (searchEngine: NewTabSearchEngine) => {
      safeRun(async () => {
        await helper("preferences").setNewTabSearchEngine(searchEngine);
        setSearchEngine(searchEngine);
      });
    },
    [safeRun],
  );

  const onDatetimeChange = useCallback(
    (datetime: NewTabDateTime) => {
      safeRun(async () => {
        await helper("preferences").setNewTabDatetime(datetime);
        setDatetime((prev) => ({ ...prev, ...datetime }));
      });
    },
    [safeRun],
  );

  const onSiteAdd = useCallback(
    (id: number, title: string, url: string) => {
      safeRun(async () => {
        const _url = new URL(url);
        const site = {
          title,
          url,
          logo: `https://www.google.com/s2/favicons?sz=64&domain_url=${_url.origin}`,
        } as NewTabSite;
        await helper("preferences").addNewTabSite(id, site);
        setSites((prev) => ({ ...prev, [id]: site }));
        toastMessage("success", SystemMessage.SUCCESSFULLY_ADDED_FAV_SITE);
        closePopup();
      });
    },
    [safeRun],
  );

  const onSiteRemove = useCallback(
    (id: number) => {
      safeRun(async () => {
        await helper("preferences").removeNewTabSite(id);
        setSites((prev) => {
          const sites = { ...prev };
          delete sites[id];
          return sites;
        });
        toastMessage("success", SystemMessage.SUCCESSFULLY_REMOVE_FAV_SITE);
      });
    },
    [safeRun],
  );

  const onSiteMove = useCallback(
    (from: number, to: number) => {
      if (from === to) return;
      setSites((prev) => moveSite(prev, from, to));
      safeRun(
        () => helper("preferences").moveNewTabSite(from, to),
        // Puts it back when the new place was not saved.
        { failure: () => setSites((prev) => moveSite(prev, to, from)) },
      );
    },
    [safeRun],
  );

  const updateImage = useCallback(async () => {
    if (background !== "unsplash") {
      setImage(undefined);
      retryCountRef.current = 0;
      return;
    }

    const image = await helper("image").getImageForDisplay();
    if (!image) {
      if (retryCountRef.current++ === 0) setTimeout(updateImage, 100);
      else if (retryCountRef.current++ < MAX_RETRIES)
        setTimeout(updateImage, 250 * Math.pow(2, retryCountRef.current));
    } else {
      setImage(image);
      retryCountRef.current = 0;
    }
  }, [background]);

  const closeCustomize = useCallback(() => setCustomizing(false), []);

  const openAddSite = useCallback(
    (id: number) => {
      openDialog(<AddSite id={id} onAdd={onSiteAdd} />, ADD_SITE_TITLE);
    },
    [onSiteAdd],
  );

  // Saved sites in their slots, then one "Add" for the first free slot.
  const favSites = useMemo(() => {
    const ids = Array.from({ length: 10 }, (_, index) => index);
    const free = ids.find((id) => !(id in sites));
    const used = ids.filter((id) => id in sites);
    const shown = drag ? moveId(used, drag.from, drag.to) : used;

    const onDragStart = (event: DragEvent<HTMLLIElement>, id: number) => {
      const tile = event.currentTarget;
      const box = tile.getBoundingClientRect();
      event.dataTransfer.effectAllowed = "all";
      // The browser would show the link's address instead of the tile.
      event.dataTransfer.setDragImage(
        tile,
        event.clientX - box.left,
        event.clientY - box.top,
      );
      // After the browser has its picture of the tile, which is then dimmed.
      setTimeout(() => setDrag({ from: id, to: id }));
    };

    const onKeyDown = (event: KeyboardEvent<HTMLLIElement>, place: number) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!step || !event.shiftKey || used[place + step] === undefined) return;
      event.preventDefault();
      const tile = event.currentTarget;
      const next =
        step > 0 ? tile.nextElementSibling : tile.previousElementSibling;
      flushSync(() => onSiteMove(used[place], used[place + step]));
      // The focus follows the shortcut to its new place.
      next?.querySelector("a")?.focus();
    };

    return (
      <>
        {shown.map((id, place) => {
          const site = sites[id];
          const icon = sharpIcon(site.logo);
          return (
            <li
              key={`site-${id}`}
              className={clsx(styles.app, {
                [styles.dragged]: drag?.from === id,
              })}
              onDragStart={(event) => onDragStart(event, id)}
              onDragEnter={() =>
                setDrag((prev) => prev && { ...prev, to: used[place] })
              }
              onDragEnd={() => setDrag(undefined)}
              onKeyDown={(event) => onKeyDown(event, place)}
            >
              <a
                href={site.url}
                className={styles.appLink}
                aria-keyshortcuts={"Shift+ArrowLeft Shift+ArrowRight"}
              >
                <span className={styles.fav}>
                  {/* The key loads the right icon at once after a move. */}
                  <SiteIcon key={icon} src={icon} />
                </span>
                <span className={styles.appName}>{site.title}</span>
              </a>
              <button
                type={"button"}
                className={styles.remove}
                aria-label={`Remove ${site.title}`}
                onClick={() => {
                  onSiteRemove(id);
                }}
              >
                <PlusIcon aria-hidden={true} />
              </button>
            </li>
          );
        })}
        {free !== undefined ? (
          <li className={styles.app}>
            <button
              type={"button"}
              className={styles.appLink}
              onClick={() => openAddSite(free)}
            >
              <span className={clsx(styles.fav, styles.add)}>
                <PlusIcon aria-hidden={true} />
              </span>
              <span className={styles.appName}>Add</span>
            </button>
          </li>
        ) : null}
      </>
    );
  }, [drag, onSiteMove, onSiteRemove, openAddSite, sites]);

  const scene = SCENE_BACKGROUNDS.includes(background);

  const customStyles = useMemo(() => {
    if (SCENE_BACKGROUNDS.includes(background)) return {};
    if (background === "unsplash" && image) {
      return {
        backgroundImage: `url("${image?.blob}")`,
      };
    } else {
      return { background: `${background}` };
    }
  }, [background, image]);

  useEffect(() => {
    updateImage();
  }, [updateImage]);

  useEffect(() => {
    if (image?.blob) savePhotoThumb(image.blob, setPhotoThumb);
  }, [image]);

  useEffect(() => {
    safeRun(async () => {
      const newtab = (await helper("preferences").get(
        "new_tab",
      )) as NewTabPreferences;

      setBackground(newtab.background);
      setDatetime(newtab.datetime);
      setSearchEngine(newtab.search_engine);
      setSites(newtab.sites);
    });
  }, [safeRun]);

  return (
    <div
      className={clsx(styles.page, { [styles.scene]: scene })}
      data-ink={
        scene && sceneColours(minutesOf(now), theme === "dark").inkDark
          ? "dark"
          : "light"
      }
      style={{ ...customStyles }}
    >
      {scene ? <Scene now={now} dark={theme === "dark"} /> : null}
      {ads === "full" ? (
        <div className={clsx("absolute no-overflow", styles.fullAds)}>
          <DisplayAds
            width={3840}
            height={2160}
            divWidth={"100%"}
            divHeight={"100%"}
          />
        </div>
      ) : null}

      <header className={styles.bar}>
        {/* A ban shows even when the status is hidden; Wallet explains it. */}
        {show.status || ban ? (
          <button
            type={"button"}
            className={clsx(styles.glass, styles.pill)}
            onClick={async () => {
              await openInTab(INTERNAL_PATHS.earnings);
            }}
          >
            <SwashMark className={styles.logo} aria-hidden={true} />
            <span className={"sr-only"}>Open Swash</span>
            {ban ? (
              <span className={styles.status}>
                <span
                  className={clsx(styles.dot, styles.banned)}
                  aria-hidden={true}
                />
                {ban === "device" ? "Device banned" : "Account banned"}
              </span>
            ) : active !== undefined ? (
              <span className={styles.status}>
                <span
                  className={clsx(styles.dot, { [styles.off]: !active })}
                  aria-hidden={true}
                />
                {active ? "On" : "Off"}
                {Number.isNaN(balance) ? null : (
                  <>
                    {" "}
                    · {formatFigure(balance)}
                    <span className={styles.unit}> SWASH</span>
                  </>
                )}
              </span>
            ) : null}
          </button>
        ) : (
          <span />
        )}
        <div className={clsx(styles.glass, styles.actions)}>
          <button
            type={"button"}
            className={clsx(styles.icon, styles.themeIcon)}
            aria-label={
              theme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
            onClick={(event) => toggleTheme(event.currentTarget)}
          >
            {theme === "dark" ? (
              <SunIcon aria-hidden={true} />
            ) : (
              <MoonIcon aria-hidden={true} />
            )}
          </button>
          <button
            type={"button"}
            className={styles.customize}
            aria-expanded={customizing}
            data-customize-toggle={""}
            onClick={() => {
              setCustomizing((open) => !open);
            }}
          >
            <svg viewBox={"0 0 24 24"} aria-hidden={true}>
              <path d={"M4 7h9M17 7h3M4 17h3M11 17h9"} />
              <circle cx={15} cy={7} r={2} />
              <circle cx={9} cy={17} r={2} />
            </svg>
            <span className={styles.customizeText}>Customize</span>
          </button>
        </div>
      </header>

      <main className={styles.hero}>
        {show.clock ? <DateTimeDisplay datetime={datetime} /> : null}
        {show.search ? (
          <form
            className={clsx(styles.glass, styles.search)}
            role={"search"}
            action={searchEngine?.url}
          >
            <input
              type={"search"}
              // Works because the background opens this page in a fresh tab
              // (showNewTabPage in core/events/tabs.ts).
              autoFocus
              id={searchEngine?.params || "q"}
              name={searchEngine?.params || "q"}
              autoComplete={"off"}
              aria-label={`Search with ${searchEngine?.title ?? "the web"}`}
              placeholder={`Search with ${searchEngine?.title ?? "the web"}`}
            />
          </form>
        ) : null}
      </main>

      {!show.shortcuts ? null : (
        <nav
          className={clsx(styles.glass, styles.dock)}
          aria-label={"Shortcuts"}
        >
          <ul
            onDragOver={(event) => {
              if (!drag) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
            }}
            onDrop={(event) => {
              if (!drag) return;
              event.preventDefault();
              setDrag(undefined);
              onSiteMove(drag.from, drag.to);
            }}
          >
            {favSites}
          </ul>
        </nav>
      )}

      {ads === "partial" ? (
        <div className={styles.ads}>
          <DisplayAds width={300} height={250} />
        </div>
      ) : null}

      {image && !scene && ads !== "full" ? (
        <p className={styles.copyright}>
          Photo by{" "}
          <a
            href={`${image.copyright.profile}?utm_source=Swash&utm_medium=referral`}
            target={"_blank"}
            rel={"noreferrer"}
          >
            {image.copyright.user}
          </a>{" "}
          on{" "}
          <a
            href={`${image.copyright.link}?utm_source=Swash&utm_medium=referral`}
            target={"_blank"}
            rel={"noreferrer"}
          >
            Unsplash
          </a>
        </p>
      ) : null}
      {customizing ? (
        <CustomizePanel
          background={background}
          photoThumb={photoThumb}
          searchEngine={searchEngine}
          datetime={datetime}
          show={show}
          onBackgroundChange={onBackgroundChange}
          onSearchEngineChange={onSearchEngineChange}
          onDateTimeChange={onDatetimeChange}
          onShowChange={onShowChange}
          onClose={closeCustomize}
        />
      ) : null}
    </div>
  );
}

const container = document.getElementById("newTab");
const root = createRoot(container!);
root.render(
  <ThemeProvider>
    <App />
    <ToastContainer />
    <Popup />
  </ThemeProvider>,
);
