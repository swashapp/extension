import { ReactNode, useEffect, useState } from "react";

// Remote site icons are kept in this page's local storage for a week, so a
// refresh shows them at once instead of asking the favicon service again.
const ICONS = "newTabIcons";
const ICON_TTL = 7 * 24 * 60 * 60 * 1000;
type IconCache = Record<string, { data: string; at: number }>;

function readIcons(): IconCache {
  try {
    return JSON.parse(localStorage.getItem(ICONS) || "{}") as IconCache;
  } catch {
    return {};
  }
}

function cachedIcon(src: string): string | undefined {
  if (!/^https?:/.test(src)) return src;
  const hit = readIcons()[src];
  return hit && Date.now() - hit.at < ICON_TTL ? hit.data : undefined;
}

function saveIcon(src: string, data: string) {
  try {
    const now = Date.now();
    const icons = Object.fromEntries(
      Object.entries(readIcons()).filter(([, hit]) => now - hit.at < ICON_TTL),
    );
    icons[src] = { data, at: now };
    localStorage.setItem(ICONS, JSON.stringify(icons));
  } catch {
    // Storage is full or blocked; the icon then loads on each visit.
  }
}

// Whether the icon is a coloured square, with sharp or slightly rounded
// corners. Round, transparent and white icons are not.
function isSolid(img: HTMLImageElement): boolean {
  if (img.naturalWidth !== img.naturalHeight) return false;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return false;
  try {
    context.drawImage(img, 0, 0, size, size);
    const { data } = context.getImageData(0, 0, size, size);
    // Three points on each edge, away from the corners.
    const edge = [16, 32, 48]
      .flatMap((at) => [
        [at, 1],
        [at, size - 2],
        [1, at],
        [size - 2, at],
      ])
      .map(([x, y]) => {
        const start = (y * size + x) * 4;
        return data.slice(start, start + 4);
      });
    return (
      edge.every((pixel) => pixel[3] > 250) &&
      edge.some((pixel) => Math.min(pixel[0], pixel[1], pixel[2]) < 240)
    );
  } catch {
    // The page may not read an icon that came from a plain image request.
    return false;
  }
}

// A site's icon for a white tile. The tile drops its margin for an icon with
// `data-solid`.
export function SiteIcon({
  src,
  onError,
}: {
  src: string;
  onError?: () => void;
}): ReactNode {
  const [solid, setSolid] = useState<boolean>();
  const [shown, setShown] = useState<string | undefined>(() => cachedIcon(src));

  useEffect(() => {
    const hit = cachedIcon(src);
    if (hit) {
      setShown(hit);
      return;
    }
    let live = true;
    fetch(src)
      .then((response) =>
        response.ok ? response.blob() : Promise.reject(response.status),
      )
      .then(
        (blob) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          }),
      )
      .then((data) => {
        saveIcon(src, data);
        if (live) setShown(data);
      })
      .catch(() => {
        // Fall back to a plain image request.
        if (live) setShown(src);
      });
    return () => {
      live = false;
    };
  }, [src]);

  // Not draggable itself, so a drag takes the whole shortcut.
  return shown ? (
    <img
      src={shown}
      alt={""}
      draggable={false}
      data-solid={solid || undefined}
      // Hidden until checked, so the icon does not change size on screen.
      style={solid === undefined ? { visibility: "hidden" } : undefined}
      onLoad={(event) => setSolid(isSolid(event.currentTarget))}
      onError={onError}
    />
  ) : null;
}
