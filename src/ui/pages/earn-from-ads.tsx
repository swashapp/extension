import clsx from "clsx";
import { ReactNode, useCallback, useEffect, useState } from "react";

import { helper } from "@/helper";
import { AdsType } from "@/types/ads.type";
import { AdsPreferences } from "@/types/storage/preferences.type";
import { PageAd } from "@/ui/components/page-ad/page-ad";
import { Switch } from "@/ui/components/switch/switch";
import { TextListManagement } from "@/ui/components/text-list-management/text-list-management";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";
import {
  matchPatternToSiteUrl,
  siteUrlTransformer,
} from "@/utils/transformer.util";
import { isValidURL } from "@/utils/validator.util";

import styles from "./earn-from-ads.module.css";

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
              <div className={"flex col gap4"}>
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
        <PageAd />
      </div>
    </div>
  );
}
