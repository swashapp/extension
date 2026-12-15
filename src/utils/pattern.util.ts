function regExpEscape(str: string) {
  return str.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&");
}

export function regex(input: string, regex: string) {
  return !!input.match(regex);
}

export function wildcard(input: string, wildcard: string) {
  const regex = new RegExp(
    "^" + wildcard.split(/\*+/).map(regExpEscape).join(".*") + "$",
  );
  return !!input.match(regex);
}

type UrlParts = { scheme: string; hostname: string; path: string };

// Every module item checks the same request URL, so keep the last parse.
let lastUrl: string | undefined;
let lastParts: UrlParts | null = null;

function parseUrlParts(urlString: string): UrlParts | null {
  if (urlString === lastUrl) return lastParts;
  let parts: UrlParts | null;
  try {
    const parsedUrl = new URL(urlString);
    parts = {
      scheme: parsedUrl.protocol.slice(0, -1).toLowerCase(),
      hostname: parsedUrl.hostname.toLowerCase(),
      path: `${parsedUrl.pathname}${parsedUrl.search}`,
    };
  } catch {
    parts = null;
  }
  lastUrl = urlString;
  lastParts = parts;
  return parts;
}

function matchPatternUrl(urlString: string, pattern: string): boolean {
  if (pattern === "<all_urls>") {
    return /^(https?|wss?|ftp|file):\/\//i.test(urlString);
  }

  const parsedPattern = pattern.match(/^([^:]+):\/\/([^/]+)(\/.*)?$/);
  if (!parsedPattern) {
    return wildcard(urlString, pattern);
  }

  const parts = parseUrlParts(urlString);
  if (!parts) return false;

  const [, scheme, hostPattern, pathPattern = "/*"] = parsedPattern;
  const urlScheme = parts.scheme;

  if (scheme === "*") {
    if (urlScheme !== "http" && urlScheme !== "https") return false;
  } else if (scheme.toLowerCase() !== urlScheme) {
    return false;
  }

  const hostname = parts.hostname;
  const normalizedHost = hostPattern.toLowerCase();
  if (normalizedHost !== "*") {
    if (normalizedHost.startsWith("*.")) {
      const baseHost = normalizedHost.slice(2);
      if (hostname !== baseHost && !hostname.endsWith(`.${baseHost}`)) {
        return false;
      }
    } else if (hostname !== normalizedHost) {
      return false;
    }
  }

  return wildcard(parts.path, pathPattern);
}

export function matchesWebRequestFilter(
  url: string,
  type: string,
  filter?: { urls?: string[]; types?: string[] },
): boolean {
  if (!filter) return true;
  if (filter.types && filter.types.length > 0 && !filter.types.includes(type)) {
    return false;
  }
  if (filter.urls && filter.urls.length > 0) {
    return filter.urls.some((pattern) => matchPatternUrl(url, pattern));
  }
  return true;
}
