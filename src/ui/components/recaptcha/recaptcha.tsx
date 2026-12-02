import clsx from "clsx";
import { CSSProperties, useEffect, useRef, useState } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { WEBSITE_URLs } from "@/paths";
import { Button } from "@/ui/components/button/button";
import { WaitingProgressBar } from "@/ui/components/progress/waiting-progress";
import { useTheme } from "@/ui/context/theme.context";

import styles from "./recaptcha.module.css";

// The frame always lays out at this size, which holds Google’s 400 × 580
// image challenge, and scales down as a whole where there is less room
// (ADR 0035). Keep in step with recaptcha.module.css.
const FRAME_WIDTH = 534;
const FRAME_HEIGHT = 620;
// The dialog around the frame: its margins, padding and Back button.
const DIALOG_ROOM = 200;

export function Recaptcha({
  className = "",
  onBack,
  onDataReceived,
}: {
  className?: string;
  onBack: () => void;
  onDataReceived: ({
    token,
    referral,
    device,
  }: {
    token: string;
    referral: string;
    device: string;
  }) => void;
}) {
  const { theme } = useTheme();
  const [visible, setVisible] = useState<boolean>(false);
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const fit = () => {
      // Hidden steps measure zero; they fit again when shown.
      if (!element.clientWidth) return;
      const room = Math.min(
        element.clientWidth / FRAME_WIDTH,
        (window.innerHeight - DIALOG_ROOM) / FRAME_HEIGHT,
      );
      setScale(Math.min(1, Math.max(0.4, room)));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  useEffect(() => {
    window.onmessage = (
      event: MessageEvent<{ token: string; referral: string; device: string }>,
    ) => {
      onDataReceived(event.data);
    };
  }, [onDataReceived]);

  return (
    <div className={clsx("flex col gap40", styles.root)}>
      <div className={className}>
        <div
          ref={box}
          className={clsx("flex col justify-center", styles.container)}
          style={{ "--frame-scale": scale } as CSSProperties}
        >
          {visible ? null : <WaitingProgressBar />}
          <iframe
            title={"Human Check"}
            src={`${WEBSITE_URLs.recaptcha}?theme=${theme}`}
            scrolling={"no"}
            className={styles.frame}
            style={{ display: visible ? undefined : "none" }}
            onLoad={() => setVisible(true)}
          >
            <p>Your browser does not support iframe.</p>
          </iframe>
        </div>
        <Button text={"Back"} color={ButtonColors.SECONDARY} onClick={onBack} />
      </div>
    </div>
  );
}
