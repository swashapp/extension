import { AppCoordinator } from "@/core/app-coordinator";
import { BaseStorageManager } from "@/core/base/storage.manager";
import { InitialPreferences } from "@/core/data/initial-preferences";
import { LOCAL_STORAGE_KEYS } from "@/core/storage/keys";
import { AdsType } from "@/types/ads.type";
import {
  NewTabDateTime,
  NewTabSearchEngine,
  NewTabSite,
} from "@/types/new-tab.type";
import { PreferencesStorage } from "@/types/storage/preferences.type";
import { getTimestamp } from "@/utils/date.util";
import { moveSite } from "@/utils/new-tab.util";

export class PreferenceManager extends BaseStorageManager<PreferencesStorage> {
  private static instance: PreferenceManager;

  private constructor(protected coordinator: AppCoordinator) {
    super(InitialPreferences, LOCAL_STORAGE_KEYS.PREFERENCES);
  }

  public static async getInstance(
    coordinator: AppCoordinator,
  ): Promise<PreferenceManager> {
    if (!PreferenceManager.instance) {
      const instance = new PreferenceManager(coordinator);
      await instance.init();
      PreferenceManager.instance = instance;
    }
    return PreferenceManager.instance;
  }

  public async setAdsStatus(status: AdsType) {
    await this.updateValue("ads", (ads) => ({ ...ads, status }));
  }

  public async addAdsFilter(url: string): Promise<void> {
    const pattern = `*://${new URL(url).host}/*`;
    await this.updateValue("ads", (ads) => ({
      status: { ...ads.status },
      filters: {
        endsAt: ads.filters.endsAt,
        urls: [...new Set([...ads.filters.urls, pattern])],
      },
    }));
  }

  public async removeAdsFilter(url: string) {
    const pattern = `*://${new URL(url).host}/*`;
    await this.updateValue("ads", (ads) => ({
      status: { ...ads.status },
      filters: {
        endsAt: ads.filters.endsAt,
        urls: ads.filters.urls.filter((item) => item !== pattern),
      },
    }));
  }

  public async pauseAd(seconds: number) {
    const endsAt = getTimestamp() + seconds * 1000;
    await this.updateValue("ads", (ads) => ({
      ...ads,
      filters: { ...ads.filters, endsAt },
    }));
  }

  public async setNewTabBackground(background: string) {
    await this.updateValue("new_tab", (newtab) => ({ ...newtab, background }));
  }

  public async setNewTabSearchEngine(search_engine: NewTabSearchEngine) {
    await this.updateValue("new_tab", (newtab) => ({
      ...newtab,
      search_engine,
    }));
  }

  public async setNewTabDatetime(datetime: NewTabDateTime) {
    await this.updateValue("new_tab", (newtab) => ({ ...newtab, datetime }));
  }

  public async addNewTabSite(id: number, site: NewTabSite) {
    await this.updateValue("new_tab", (newtab) => ({
      ...newtab,
      sites: { ...newtab.sites, [id]: site },
    }));
  }

  public async removeNewTabSite(id: number) {
    await this.updateValue("new_tab", (newtab) => {
      delete newtab.sites[id];
      return { ...newtab };
    });
  }

  public async moveNewTabSite(from: number, to: number) {
    await this.updateValue("new_tab", (newtab) => ({
      ...newtab,
      sites: moveSite(newtab.sites, from, to),
    }));
  }

  public getFavoriteCharities() {
    return this.get("charities");
  }

  public async addCharityToFavorite(id: string) {
    await this.updateValue("charities", (charities) =>
      [...new Set([...charities, id])].sort(),
    );
  }

  public async removeCharityToFavorite(id: string) {
    await this.updateValue("charities", (charities) =>
      charities.filter((item) => item !== id).sort(),
    );
  }
}
