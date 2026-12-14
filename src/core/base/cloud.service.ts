import { BaseError } from "@/base-error";
import { waitForOAuthToken } from "@/core/events/oauth";
import { CacheManager } from "@/core/managers/cache.manager";
import { SystemMessage } from "@/enums/message.enum";
import { HashAlgorithm } from "@/enums/security.enum";
import { OnlineFile } from "@/types/file.type";
import { CacheStorage } from "@/types/storage/cache.type";
import { openInNewTab } from "@/utils/browser.util";
import { Logger } from "@/utils/log.util";
import { hash } from "@/utils/security.util";

export abstract class BaseCloudService {
  private readonly EXTENSION_ID = "authsaz@gmail.com";
  private readonly REDIRECT_URL: string;
  protected readonly logger = new Logger(this.constructor.name);

  protected constructor(
    private name: keyof CacheStorage["session"],
    private cache: CacheManager,
    private clientId: string,
    private authUrl: string,
    private scopes: string,
    private ttl: number,
  ) {
    this.REDIRECT_URL = `https://callbacks.swashapp.io/${hash(
      HashAlgorithm.SHA256,
      this.EXTENSION_ID,
    )}/${this.name.replace("_", "").toLowerCase()}`;
    this.logger.info("Initialization completed");
  }

  private async authenticate() {
    this.logger.debug("Begin authentication process");
    const params = new URLSearchParams({
      response_type: "token",
      client_id: this.clientId,
      redirect_uri: this.REDIRECT_URL,
      scope: this.scopes,
    }).toString();

    const tab = await openInNewTab(`${this.authUrl}?${params}`);
    if (tab.id) {
      this.logger.debug("Authentication tab opened successfully");
      const accessToken = await waitForOAuthToken(tab.id, {
        name: this.name,
        ttl: this.ttl,
      });
      this.logger.debug("Auth token acquired successfully");
      await this.cache.setSession(this.name, accessToken, this.ttl);
      this.logger.info("Session token set in cache");
    } else {
      this.logger.error("Failed to open authentication tab");
      throw new BaseError(SystemMessage.FAILED_TAB_OPEN);
    }
  }

  private async generateToken() {
    if (!this.cache.getSession(this.name)) {
      this.logger.debug("No valid session found, starting authentication");
      await this.authenticate();
    } else {
      this.logger.debug("Using existing session token from cache");
    }
    return `Bearer ${this.cache.getSession(this.name)}`;
  }

  protected async getAuthorization() {
    this.logger.debug("Generating authorization header");
    return {
      Authorization: await this.generateToken(),
    };
  }

  public abstract list(size?: number): Promise<OnlineFile[]>;
  public abstract upload(file: File): Promise<void>;
  public abstract download(file: string): Promise<Blob>;
}
