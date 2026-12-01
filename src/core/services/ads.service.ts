import { BaseError } from "@/base-error";
import { SystemMessage } from "@/enums/message.enum";
import { RegisterAdServerRes } from "@/types/api/ads.type";
import { Managers } from "@/types/app.type";
import { AdsServicesConfiguration } from "@/types/storage/configuration.type";
import { Logger } from "@/utils/log.util";

import { ApiService } from "./api.service";

async function transformer<T>(response: Response): Promise<T> {
  if (response.status === 200) {
    return (await response.json()) as T;
  } else throw new BaseError(SystemMessage.FAILED_AD_SERVER_API_CALL);
}

export class AdsService {
  private api!: ApiService;
  private service!: AdsServicesConfiguration;
  private readonly logger = new Logger(this.constructor.name);

  constructor(protected manager: Managers) {
    this.logger.info("Start initialization");
    this.updateConfig();

    manager.coordinator.subscribe("isOutOfDate", (value, oldValue) => {
      if (value !== oldValue && !value) {
        this.logger.info("Updating configuration");
        this.updateConfig();
        this.logger.info("Configuration updated");
      }
    });

    this.logger.info("Initialization completed");
  }

  private updateConfig() {
    this.service = this.manager.configs.get("apis").ads;
    this.api = new ApiService(
      this.service.base,
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: this.service.timeout,
      },
      this.manager.cache,
    );
  }

  private async findZone(
    width: number,
    height: number,
  ): Promise<{ id: string; uuid?: string } | undefined> {
    this.logger.debug("Registering to ad server");

    if (this.service.use_ad_server) {
      const info = await this.api.fetch<
        { address: string },
        RegisterAdServerRes
      >(
        {
          ...this.service.register,
          data: {
            address: this.manager.wallet.getAddress(),
          },
        },
        transformer,
      );
      return {
        id: info.foreignId,
        uuid: info.zones.find(({ name }) => name === `${width}x${height}`)
          ?.uuid,
      };
    } else {
      return {
        id: "0x000",
        uuid: "0x000",
      };
    }
  }

  public async getAdSlot(width: number, height: number) {
    if (!this.manager.coordinator.isReady()) {
      this.logger.debug("Coordinator not ready, skipping ad slot retrieval");
      return { id: "", uuid: undefined };
    }
    this.logger.debug(`Retrieving ad slot for ${width}x${height}`);
    const found = await this.findZone(width, height);
    if (found) {
      this.logger.debug(`Ad zone found for dimensions ${width}x${height}`);
    } else {
      this.logger.debug(
        `No matching ad zone for dimensions ${width}x${height}`,
      );
    }
    return found;
  }
}
