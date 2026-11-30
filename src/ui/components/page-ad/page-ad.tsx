import clsx from "clsx";
import { ReactNode, useEffect, useRef, useState } from "react";

import { DisplayAds } from "@/ui/components/display-ads/display-ads";

import styles from "./page-ad.module.css";

const WIDTH = 320;
const HEIGHT = 100;

// The dashboard's 320×100 ad (the same zone as the popup). Pages place it in
// their shorter column; in a column narrower than 320 px it scales down.
export function PageAd({
  placement = "column",
}: {
  placement?: "column" | "end";
}): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(1);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setScale(Math.min(1, entry.contentRect.width / WIDTH));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={clsx(styles.container, {
        [styles.end]: placement === "end",
      })}
      style={{ height: HEIGHT * scale }}
    >
      <div
        className={styles.frame}
        style={{ transform: scale < 1 ? `scale(${scale})` : undefined }}
      >
        <DisplayAds width={WIDTH} height={HEIGHT} />
      </div>
    </div>
  );
}
