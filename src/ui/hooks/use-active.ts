import { useEffect, useState } from "react";
import { storage } from "webextension-polyfill";

import { LOCAL_STORAGE_KEYS } from "@/core/storage/keys";
import { helper } from "@/helper";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";

// Whether Swash is on, and a setter for a page that just saved a change.
// Undefined until it loads, which starts once `ready`. The popup or another
// tab can change it while the page is open, so the page reads it again then.
export function useActive(
  ready = true,
): [boolean | undefined, (active: boolean) => void] {
  const { safeRun } = useErrorHandler();
  const [active, setActive] = useState<boolean>();

  useEffect(() => {
    if (!ready) return;
    let live = true;
    const read = () =>
      safeRun(async () => {
        const value = await helper("coordinator").get("isActive");
        if (live) setActive(Boolean(value));
      });
    const onChanged = (changes: Record<string, unknown>, area: string) => {
      if (area === "local" && LOCAL_STORAGE_KEYS.COORDINATOR in changes) read();
    };
    storage.onChanged.addListener(onChanged);
    read();
    return () => {
      live = false;
      storage.onChanged.removeListener(onChanged);
    };
  }, [ready, safeRun]);

  return [active, setActive];
}
