import { MatchType } from "@/enums/pattern.enum";
import { FilterStorage } from "@/types/storage/privacy.type";

import { regex, wildcard } from "./pattern.util";

// A site filter `*://host/*` also covers the host with or without a leading
// `www.`, compared on the parsed host so lookalikes never match (ADR 0050).
function matchSite(input: string, value: string): boolean {
  const site = value.match(/^\*:\/\/([^/*]+)\/\*$/);
  if (!site) return false;
  try {
    const bare = (host: string) => host.toLowerCase().replace(/^www\./, "");
    return bare(new URL(input).host) === bare(site[1]);
  } catch {
    return false;
  }
}

export function match(input: string, filters: FilterStorage[]): boolean {
  let ret = false;
  for (const f of filters) {
    switch (f.type) {
      case MatchType.Regex:
        ret = regex(input, f.value);
        break;
      case MatchType.Wildcard:
        ret = wildcard(input, f.value) || matchSite(input, f.value);
        break;
      case MatchType.Exact:
        ret = input === f.value;
        break;
    }
    if (ret) return ret;
  }
  return ret;
}
