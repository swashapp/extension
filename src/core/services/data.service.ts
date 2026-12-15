import { ensureFlushAlarm, scheduleDelayedFlush } from "@/core/events/alarms";
import { UserService } from "@/core/services/user.service";
import { StreamCategory, StreamCategoryLowered } from "@/enums/stream.enum";
import { Managers } from "@/types/app.type";
import { CollectedMessage, Message } from "@/types/message.type";
import {
  getAppVersion,
  getBrowserLanguage,
  getSystemInfo,
} from "@/utils/browser.util";
import { getAge, getTimestamp } from "@/utils/date.util";
import { match } from "@/utils/filter.util";
import { uuid } from "@/utils/id.util";
import { Logger } from "@/utils/log.util";
import { anonymiseIdentity, enforcePolicy } from "@/utils/privacy.util";

import { PublishOutcome, StreamService } from "./stream.service";

const MAX_REJECTED_BEFORE_SEND = 3;
// Any positive delay queues the message; the alarm then flushes it.
const IMMEDIATE_FALLBACK_DELAY_MS = 1;

export class DataService {
  private flushPromise: Promise<void> | null = null;
  private streams: Record<string, StreamService> = {};
  private readonly logger = new Logger(this.constructor.name);

  constructor(
    protected managers: Managers,
    protected user: UserService,
  ) {
    this.onOutOfDate = this.onOutOfDate.bind(this);
    this.onActiveChange = this.onActiveChange.bind(this);
    this.sendDelayed = this.sendDelayed.bind(this);

    // Build from the stored config even if isOutOfDate was left true by a
    // worker that stopped mid-update; the stored config is always complete.
    this.buildStreams();
    this.managers.coordinator.subscribe("isOutOfDate", this.onOutOfDate);

    this.onActiveChange(this.managers.coordinator.get("isActive"));
    this.managers.coordinator.subscribe("isActive", this.onActiveChange);
  }

  private onOutOfDate(value: boolean, oldValue: boolean): void {
    if (value !== oldValue && !value) this.buildStreams();
  }

  private buildStreams(): void {
    for (const key of Object.values(StreamCategory)) {
      this.streams[key] = new StreamService(
        this.managers.configs.get("apis").streams[
          key.toLowerCase() as StreamCategoryLowered
        ],
        this.managers.wallet,
        this.managers.cache,
      );
      this.logger.info(`Initialization completed for ${key} stream`);
    }
  }

  private onActiveChange(value: boolean): void {
    void ensureFlushAlarm(value).catch((error) => {
      this.logger.error("Failed to sync flush alarm", error);
    });
    if (value) {
      this.logger.info("Delayed flush alarm enabled");
      void this.sendDelayed().catch((error) => {
        this.logger.error("Failed to flush overdue messages", error);
      });
    } else {
      this.logger.info("Delayed flush alarm disabled");
    }
  }

  private async getSessionId(): Promise<string> {
    let sessionId = this.managers.cache.getSession("data_session_id");
    if (!sessionId) {
      this.logger.debug("No session id found, generating new one");
      sessionId = uuid();
    }
    await this.managers.cache.setSession(
      "data_session_id",
      sessionId,
      this.managers.configs.get("apis").streams.session_ttl,
    );

    return sessionId;
  }

  // `pageUrl` is the page the data came from, when it differs from the
  // origin; an excluded page drops the message too.
  public async collect(
    collected: CollectedMessage,
    pageUrl?: string,
  ): Promise<void> {
    this.logger.debug("Collecting message");
    // Content scripts injected before Swash was turned off still send.
    if (!this.managers.coordinator.get("isActive")) {
      this.logger.info("Message dropped while Swash is off");
      return;
    }
    if (!collected.origin) collected.origin = "undetermined";
    const filters = this.managers.privacy.get("filters");
    if (
      match(collected.origin, filters) ||
      (pageUrl !== undefined && match(pageUrl, filters))
    ) {
      this.logger.info("Message filtered due to privacy rules");
      return;
    }

    const [
      { birth, gender, income },
      { userAgent: agent, ...platform },
      sessionId,
    ] = await Promise.all([
      this.user.getAdditionalInfo(),
      getSystemInfo(),
      this.getSessionId(),
    ]);
    const { country_name, city } = this.managers.cache.getData("location");
    const age = birth ? `${getAge(+birth)}` : "";

    const publisherId = this.managers.wallet.getAddress();
    collected.header.version = getAppVersion();

    const message: Message = {
      ...collected,
      identity: {
        publisherId,
        sessionId,
        uid: anonymiseIdentity(publisherId, collected),
        country: country_name,
        city,
        age,
        gender,
        income,
        agent,
        platform,
        language: getBrowserLanguage(),
      },
    };

    enforcePolicy(message, this.managers.privacy.get("masks"));
    this.logger.debug("Message prepared for sending");
    // Two tries are enough now that a failure falls back to the queue.
    const outcome = await this.send(
      message,
      this.managers.preferences.get("delay"),
      { maxRetries: 2 },
    );
    // Queue only here, not in send(): the flush also calls send(message, 0)
    // and must not queue its own rows again.
    if (outcome === "retryable" || outcome === "no-stream") {
      this.logger.warn("Immediate send failed; moving message to the queue");
      await this.send(message, IMMEDIATE_FALLBACK_DELAY_MS);
    }
  }

  public async send(
    message: Message,
    delay: number = 0,
    options?: { maxRetries?: number },
  ): Promise<PublishOutcome | "queued" | "no-stream"> {
    if (delay > 0) {
      this.logger.debug("Adding message to delayed queue");
      await this.managers.message.add(message);
      await scheduleDelayedFlush(delay);
      return "queued";
    }

    this.logger.debug("Sending message immediately");
    delete message.origin;
    const stream = this.streams[message.header.category];
    if (!stream) {
      // A missing stream is a local state problem, not a bad message: keep it.
      this.logger.warn(
        `No stream configured for category ${message.header.category}`,
      );
      return "no-stream";
    }

    const outcome = await stream.publish(message, options?.maxRetries);
    if (outcome === "sent") {
      this.logger.info("Message published to stream");
      try {
        await this.managers.message.increment(message.header.module);
        this.logger.debug("Message count incremented");
      } catch (error) {
        this.logger.error("Failed to increment message stats", error);
      }
    }
    return outcome;
  }

  public sendDelayed(): Promise<void> {
    if (this.flushPromise) return this.flushPromise;

    this.flushPromise = this.runDelayedFlush().finally(() => {
      this.flushPromise = null;
    });
    return this.flushPromise;
  }

  private async runDelayedFlush(): Promise<void> {
    const age = getTimestamp() - this.managers.preferences.get("delay");
    const rows = await this.managers.message.getOlderThan(age);
    if (rows.length === 0) return;

    // Rejected rows are dropped only after another row in this flush was
    // accepted. That proves the endpoint works, so a misconfigured endpoint
    // rejecting every row can never wipe the queue. Newest rows go first so
    // old rejected rows can never block fresh rows from proving the endpoint.
    const rejected: number[] = [];
    let sent = 0;

    for (const row of [...rows].sort((a, b) => b.id - a.id)) {
      const message = { ...row.message };
      delete message.origin;
      this.logger.debug("Sending delayed message");
      const outcome = await this.send(message, 0, { maxRetries: 2 });
      if (outcome === "sent") {
        sent++;
        await this.managers.message.remove(row.id);
      } else if (outcome === "no-stream") {
        // Keep the row, but let the rows behind it go out.
        continue;
      } else if (outcome === "permanent") {
        rejected.push(row.id);
        if (sent === 0 && rejected.length >= MAX_REJECTED_BEFORE_SEND) {
          this.logger.warn(
            "Stopping delayed flush: endpoint rejects every message",
          );
          break;
        }
      } else {
        this.logger.warn(
          `Stopping delayed flush at message ${row.id}; will retry on next alarm`,
        );
        break;
      }
    }

    if (sent === 0) return;
    for (const id of rejected) {
      this.logger.warn(`Dropping rejected delayed message ${id}`);
      await this.managers.message.remove(id);
    }
  }
}
