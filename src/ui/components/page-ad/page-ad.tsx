import { ReactNode, useEffect, useRef, useState } from "react";

import { DisplayAds } from "@/ui/components/display-ads/display-ads";

import styles from "./page-ad.module.css";

const SIZES = {
  banner: { width: 320, height: 100 },
  rectangle: { width: 300, height: 250 },
};

// The dashboard's ad: 320×100 (the same zone as the popup), or 300×250 where
// a column has room for it. It goes last in a page's shorter column, marked
// `is-stretch`, and sits in the middle of the space left below the cards. In
// a column narrower than the ad it scales down.
export function PageAd({
  size = "banner",
}: {
  size?: keyof typeof SIZES;
}): ReactNode {
  const { width: WIDTH, height: HEIGHT } = SIZES[size];
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(1);

  useEffect(() => {
    const element = ref.current;
    setScale(1);
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setScale(Math.min(1, entry.contentRect.width / WIDTH));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [WIDTH]);

  return (
    <div className={styles.slot}>
      <div
        ref={ref}
        className={styles.container}
        style={{ height: HEIGHT * scale }}
      >
        <div
          className={styles.frame}
          style={{
            width: WIDTH,
            transform: scale < 1 ? `scale(${scale})` : undefined,
          }}
        >
          <DisplayAds width={WIDTH} height={HEIGHT} />
        </div>
      </div>
    </div>
  );
}
