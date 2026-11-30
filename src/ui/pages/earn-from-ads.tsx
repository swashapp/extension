import clsx from "clsx";
import { ReactNode, useCallback, useEffect, useState } from "react";

import { helper } from "@/helper";
import { AdsType } from "@/types/ads.type";
import { AdsPreferences } from "@/types/storage/preferences.type";
import { SupportingArt } from "@/ui/components/art/supporting-art";
import { Switch } from "@/ui/components/switch/switch";
import { TextListManagement } from "@/ui/components/text-list-management/text-list-management";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";
import {
  matchPatternToSiteUrl,
  siteUrlTransformer,
} from "@/utils/transformer.util";
import { isValidURL } from "@/utils/validator.util";

import styles from "./earn-from-ads.module.css";

// A small drawing of where each ad type shows, in the website's line style.
function AdTypeArt({ type }: { type: keyof AdsType }): ReactNode {
  return (
    <svg viewBox={"0 0 88 64"} aria-hidden={true} className={styles.artSvg}>
      <g
        stroke={"var(--art-ink)"}
        strokeWidth={2}
        strokeLinecap={"round"}
        strokeLinejoin={"round"}
      >
        <rect
          x={8}
          y={8}
          width={72}
          height={48}
          rx={7}
          fill={"var(--art-paper)"}
        />
        <path d={"M8 18h72"} fill={"none"} />
        <circle
          cx={15}
          cy={13}
          r={1.5}
          fill={"var(--art-ink)"}
          stroke={"none"}
        />
        {type === "fullscreen" ? (
          <>
            <rect
              x={14}
              y={24}
              width={60}
              height={26}
              rx={4}
              fill={"var(--art-accent)"}
            />
            <path d={"M22 42l10-10 8 7 9-6 13 9"} fill={"none"} />
          </>
        ) : type === "notification" ? (
          <>
            <path d={"M16 28h30M16 35h22M16 42h26"} fill={"none"} />
            <rect
              x={48}
              y={23}
              width={28}
              height={16}
              rx={4}
              fill={"var(--art-secondary)"}
            />
            <path d={"M53 29h17M53 34h11"} fill={"none"} />
          </>
        ) : (
          <>
            <path d={"M16 27h28M16 34h24M16 41h28M16 48h18"} fill={"none"} />
            <rect
              x={52}
              y={24}
              width={22}
              height={26}
              rx={4}
              fill={"var(--art-accent)"}
            />
            <path d={"M57 43l5-6 4 4 4-3"} fill={"none"} />
          </>
        )}
      </g>
    </svg>
  );
}

// The three ad types, each with its own switch.
const AD_TYPES: { key: keyof AdsType; title: string; text: string }[] = [
  {
    key: "fullscreen",
    title: "Full-page ads on new tabs",
    text: "Replaces your browser’s new tab page with the Swash new tab page.",
  },
  {
    key: "notification",
    title: "Ads as notifications",
    text: "Shows an ad as a notification from your browser.",
  },
  {
    key: "integrated",
    title: "Ads on websites",
    text: "Shows Swash ads on the websites you visit. You can close any ad.",
  },
];

export function EarnFromAds(): ReactNode {
  const { safeRun } = useErrorHandler();
  const [ads, setAds] = useState<AdsType>({
    fullscreen: false,
    notification: false,
    integrated: false,
  });
  const [adsFilters, setAdsFilters] = useState<string[]>([]);

  const updateValues = useCallback(async () => {
    const { status, filters } = (await helper("preferences").get(
      "ads",
    )) as AdsPreferences;
    setAds(status);
    setAdsFilters(filters.urls.map(matchPatternToSiteUrl));
  }, []);

  const onToggleClick = useCallback(
    async (name: keyof AdsType, value: boolean) => {
      await helper("preferences").setAdsStatus({ ...ads, [name]: value });
      await updateValues();
    },
    [ads, updateValues],
  );

  useEffect(() => {
    updateValues();
  }, [updateValues]);

  return (
    <div className={"board"}>
      <section
        className={"surface-card span-8 flex col gap16"}
        aria-labelledby={"ads-types"}
      >
        <h2 id={"ads-types"} className={"card-title"}>
          Ad types
        </h2>
        <p>
          Earn even more with Swash by opting-in to receive Swash Ads on your
          favourite browser. You see ads and get paid as a thank you for your
          attention.
        </p>
        <ul className={styles.rows}>
          {AD_TYPES.map(({ key, title, text }) => (
            <li
              key={key}
              className={clsx("flex align-center gap16", styles.row)}
            >
              <span className={clsx(styles.art, styles[key])}>
                <AdTypeArt type={key} />
              </span>
              <div className={clsx("flex col gap4", styles.rowText)}>
                <h3 id={`ads-${key}`} className={styles.rowTitle}>
                  {title}
                </h3>
                <p id={`ads-${key}-text`} className={"small muted"}>
                  {text}
                </p>
              </div>
              <div className={"flex align-center gap12"}>
                <span className={"small bold"} aria-hidden={true}>
                  {ads[key] ? "On" : "Off"}
                </span>
                <Switch
                  checked={ads[key]}
                  onChange={(e) => onToggleClick(key, e.target.checked)}
                  inputProps={{
                    "aria-labelledby": `ads-${key}`,
                    "aria-describedby": `ads-${key}-text`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>
      <div className={"stack span-4"}>
        <section
          className={"surface-card flex col gap16"}
          aria-labelledby={"ads-sites"}
        >
          <div className={clsx("card-art", styles.sideArt)} aria-hidden={true}>
            <SupportingArt scene={"advertise"} />
          </div>
          <h2 id={"ads-sites"} className={"card-title"}>
            Sites without ads
          </h2>
          <p className={"small muted"}>
            If you’ve ever closed a Swash Ad by clicking ‘Forever on this site’,
            those excluded sites will be listed here. To enable ads on those
            sites again, simply click ‘Remove’ to remove them from your excluded
            domains list.
          </p>
          <TextListManagement
            placeholder={"Site address"}
            items={adsFilters}
            onAdd={(value: string) => {
              safeRun(async () => {
                await helper("preferences").addAdsFilter(value);
                const _adsFilters = new Set(adsFilters);
                _adsFilters.add(value);
                setAdsFilters([..._adsFilters]);
              });
            }}
            onRemove={(value: string) => {
              safeRun(async () => {
                await helper("preferences").removeAdsFilter(value);
                const _adsFilters = new Set(adsFilters);
                _adsFilters.delete(value);
                setAdsFilters([..._adsFilters]);
              });
            }}
            transformer={siteUrlTransformer}
            validator={isValidURL}
          />
        </section>
      </div>
    </div>
  );
}
