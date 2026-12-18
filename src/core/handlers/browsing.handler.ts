import { Bookmarks, tabs, WebRequest } from "webextension-polyfill";

import { BaseModuleHandler } from "@/core/base/module.handler";
import { DataService } from "@/core/services/data.service";
import { ModuleHandler } from "@/enums/handler.enum";
import { MatchType } from "@/enums/pattern.enum";
import { PlatformOS } from "@/enums/platform.enum";
import { Any } from "@/types/any.type";
import {
  BookmarkCollector,
  ResponseCollector,
  WebRequestCollector,
  WebRequestCollectorPattern,
} from "@/types/handler/browsing.type";
import { CollectorBase, InMemoryModules } from "@/types/handler/module.type";
import { CollectedMessage } from "@/types/message.type";
import { ModuleConfiguration } from "@/types/storage/configuration.type";
import { Logger } from "@/utils/log.util";
import { createMessageHeader } from "@/utils/message.util";
import { matchesWebRequestFilter, wildcard } from "@/utils/pattern.util";

export class BrowsingHandler extends BaseModuleHandler<ModuleHandler.BROWSING> {
  constructor(
    onDiskModules: ModuleConfiguration,
    os: PlatformOS,
    protected data: DataService,
  ) {
    super(ModuleHandler.BROWSING, onDiskModules, os);
  }

  private async processWebRequest(
    module: InMemoryModules<ModuleHandler.BROWSING>,
    item: CollectorBase<WebRequestCollector>,
    details: WebRequest.OnBeforeRequestDetailsType,
  ): Promise<void> {
    if (details.tabId < 0) return;

    const filter = item.filter ?? module.filter;
    if (!matchesWebRequestFilter(details.url, details.type, filter)) return;

    let res: CollectedMessage | null = null;
    let pageUrl: string | undefined;

    const targetListener = item.target_listener ?? "inspectRequest";
    try {
      switch (targetListener) {
        case "inspectRequest":
          res = this.inspectRequestPatterns(module, item, details);
          break;
        case "inspectReferrer":
          // The destination is the origin; the page it was left from is
          // checked for exclusion too.
          pageUrl = (await tabs.get(details.tabId)).url;
          res = this.inspectReferrer(module, item, details);
          break;
        case "inspectVisit":
          res = this.inspectVisit(module, item, details);
          break;
        default:
          Logger.warn(`Unknown target listener: ${targetListener}`);
      }

      if (res) await this.data.collect(res, pageUrl);
    } catch (error) {
      Logger.error(`Error in handleWebRequest callback: ${error}`);
    }
  }

  private async processResponse(
    module: InMemoryModules<ModuleHandler.BROWSING>,
    item: CollectorBase<ResponseCollector>,
    details: WebRequest.OnHeadersReceivedDetailsType,
  ): Promise<void> {
    const filter = item.filter ?? module.filter;
    if (!matchesWebRequestFilter(details.url, details.type, filter)) return;

    const matched = item.patterns?.some(
      (pattern) => details.statusCode === pattern.status_code,
    );

    if (matched)
      await this.data.collect({
        origin: details.url,
        header: createMessageHeader("browsing", item.name, module),
        data: {
          out: {
            statusCode: details.statusCode,
            url: details.url,
          },
          schems: [
            { jpath: "$.statusCode", type: "text" },
            { jpath: "$.url", type: "url" },
          ],
        },
      });
  }

  private inspectReferrer(
    module: InMemoryModules<ModuleHandler.BROWSING>,
    item: CollectorBase<WebRequestCollector>,
    requestDetails: WebRequest.OnBeforeRequestDetailsType,
  ): CollectedMessage | null {
    if (
      requestDetails.type !== "main_frame" ||
      (!requestDetails.originUrl && !requestDetails.initiator)
    ) {
      return null;
    }
    return {
      origin: requestDetails.url,
      header: createMessageHeader("browsing", item.name, module),
      data: {
        out: {
          url: requestDetails.url,
          originUrl: requestDetails.originUrl ?? requestDetails.initiator,
        },
        schems: [
          { jpath: "$.url", type: "url" },
          { jpath: "$.originUrl", type: "url" },
        ],
      },
    };
  }

  private inspectVisit(
    module: InMemoryModules<ModuleHandler.BROWSING>,
    item: CollectorBase<WebRequestCollector>,
    requestDetails: WebRequest.OnBeforeRequestDetailsType,
  ): CollectedMessage | null {
    if (requestDetails.type !== "main_frame") return null;
    return {
      origin: requestDetails.url,
      header: createMessageHeader("browsing", item.name, module),
      data: {
        out: {
          url: requestDetails.url,
        },
        schems: [{ jpath: "$.url", type: "url" }],
      },
    };
  }

  private inspectRequestPatterns(
    module: InMemoryModules<ModuleHandler.BROWSING>,
    item: CollectorBase<WebRequestCollector>,
    requestDetails: WebRequest.OnBeforeRequestDetailsType,
  ): CollectedMessage | null {
    if (!item.patterns) return null;

    for (const pattern of item.patterns) {
      const result = this.inspectRequestPattern(
        module,
        item,
        pattern,
        requestDetails,
      );
      if (result && Object.keys(result).length > 0) {
        return result;
      }
    }
    return null;
  }

  private inspectRequestPattern(
    module: InMemoryModules<ModuleHandler.BROWSING>,
    item: CollectorBase<WebRequestCollector>,
    pattern: WebRequestCollectorPattern,
    requestDetails: WebRequest.OnBeforeRequestDetailsType,
  ): CollectedMessage | null {
    if (requestDetails.method !== pattern.method) {
      return null;
    }

    let matchResult: RegExpExecArray | null = null;
    let isMatched = false;

    switch (pattern.pattern_type) {
      case MatchType.Regex:
        matchResult = new RegExp(pattern.url_pattern).exec(requestDetails.url);
        isMatched = matchResult !== null;
        break;
      case MatchType.Wildcard:
        isMatched = wildcard(requestDetails.url, pattern.url_pattern);
        break;
      case MatchType.Exact:
        isMatched = requestDetails.url === pattern.url_pattern;
        break;
      default:
        Logger.warn(`Unknown pattern type: ${pattern.pattern_type}`);
    }

    if (isMatched) {
      const res: Record<string, Any> = {};
      pattern.param.forEach((p: Any) => {
        let val: string | null = null;
        let query: string | null = null;

        switch (p.type) {
          case "regex":
            if (matchResult && matchResult[p.group ?? 0]) {
              val = decodeURIComponent(matchResult[p.group ?? 0]);
            }
            break;
          case "form":
            // The browser has already decoded form values.
            if (requestDetails.requestBody?.formData?.[p.key || ""]) {
              val = requestDetails.requestBody.formData[p.key || ""][0];
            }
            break;
          case "query":
            // searchParams already decodes; decoding again breaks on "%".
            query = new URL(requestDetails.url).searchParams.get(p.key ?? "");
            if (query) {
              val = query;
            }
            break;
          case "link":
            try {
              const url = new URL(requestDetails.url);
              if (["href", "origin", "hostname"].includes(p.key ?? "")) {
                val = decodeURIComponent(url[p.key as keyof URL] as string);
              }
            } catch (error) {
              Logger.error(`Invalid URL: ${requestDetails.url}`);
            }
            break;
          case "referrer":
            val = requestDetails.originUrl ?? requestDetails.initiator ?? null;
            break;
          default:
            Logger.warn(`Unknown parameter type: ${p.type}`);
        }

        if (val) {
          res[p.name] = val;
        } else if (p.default !== undefined) {
          res[p.name] = p.default;
        }
      });

      if (Object.keys(res).length === 0) return null;

      return {
        origin: requestDetails.url,
        header: createMessageHeader("browsing", item.name, module),
        data: {
          out: res,
          schems: pattern.schems,
        },
      };
    }

    return null;
  }

  public async onBeforeRequest(
    details: WebRequest.OnBeforeRequestDetailsType,
  ): Promise<void> {
    for (const module of this.modules) {
      for (const item of module.items) {
        if ((item.hook ?? "webRequest") === "webRequest") {
          await this.processWebRequest(
            module,
            item as CollectorBase<WebRequestCollector>,
            details,
          );
        }
      }
    }
  }

  public async onHeadersReceived(
    details: WebRequest.OnHeadersReceivedDetailsType,
  ): Promise<void> {
    for (const module of this.modules) {
      for (const item of module.items) {
        if (item.hook === "response") {
          await this.processResponse(
            module,
            item as CollectorBase<ResponseCollector>,
            details,
          );
        }
      }
    }
  }

  public async onBookmarkCreated(
    _id: string,
    bookmark: Bookmarks.BookmarkTreeNode,
  ): Promise<void> {
    for (const module of this.modules) {
      for (const item of module.items) {
        if (item.hook === "bookmarks") {
          await this.data.collect({
            origin: bookmark.url ?? "",
            header: createMessageHeader(
              "browsing",
              (item as CollectorBase<BookmarkCollector>).name,
              module,
            ),
            data: {
              // A copy: the privacy policy rewrites it per module in place.
              out: {
                bookmark: { ...bookmark },
              },
              schems: [
                { jpath: "$.bookmark.id", type: "id" },
                { jpath: "$.bookmark.parentId", type: "id" },
                { jpath: "$.bookmark.title", type: "text" },
                { jpath: "$.bookmark.dateAdded", type: "time" },
                { jpath: "$.bookmark.url", type: "url" },
              ],
            },
          });
        }
      }
    }
  }

  public async onBookmarkChanged(
    id: string,
    changeInfo: Bookmarks.OnChangedChangeInfoType,
  ): Promise<void> {
    for (const module of this.modules) {
      for (const item of module.items) {
        if (item.hook === "bookmarks") {
          await this.data.collect({
            origin: changeInfo.url ?? "",
            header: createMessageHeader("browsing", "Bookmark Changed", module),
            data: {
              out: {
                bookmark: { ...changeInfo, id },
              },
              schems: [
                { jpath: "$.bookmark.title", type: "text" },
                { jpath: "$.bookmark.url", type: "url" },
                { jpath: "$.bookmark.id", type: "id" },
              ],
            },
          });
        }
      }
    }
  }

  public async load(): Promise<void> {
    // Listeners are registered synchronously at top level in events/collection.ts.
  }

  public async unload(): Promise<void> {
    // Listeners are registered synchronously at top level in events/collection.ts.
  }
}
