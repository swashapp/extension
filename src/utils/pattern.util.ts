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

function matchPatternUrl(urlString: string, pattern: string): boolean {
  if (pattern === "<all_urls>") {
    return /^(https?|wss?|ftp|file):\/\//i.test(urlString);
  }

  const parsedPattern = pattern.match(/^([^:]+):\/\/([^/]+)(\/.*)?$/);
  if (!parsedPattern) {
    return wildcard(urlString, pattern);
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(urlString);
  } catch {
    return false;
  }

  const [, scheme, hostPattern, pathPattern = "/*"] = parsedPattern;
  const urlScheme = parsedUrl.protocol.slice(0, -1).toLowerCase();

  if (scheme === "*") {
    if (urlScheme !== "http" && urlScheme !== "https") return false;
  } else if (scheme.toLowerCase() !== urlScheme) {
    return false;
  }

  const hostname = parsedUrl.hostname.toLowerCase();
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

  return wildcard(`${parsedUrl.pathname}${parsedUrl.search}`, pathPattern);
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
