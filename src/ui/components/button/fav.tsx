import clsx from "clsx";
import { ReactNode, useEffect, useState } from "react";

import HeartIcon from "~/images/icons/heart.svg?react";

import styles from "./fav.module.css";

export function FavButton({
  enable,
  label,
  onClick,
}: {
  enable: boolean;
  label: string;
  // Resolves true when the new state was saved.
  onClick: (e: boolean) => Promise<boolean>;
}): ReactNode {
  const [status, setStatus] = useState(enable);

  // Favourites load after the card; follow the loaded value.
  useEffect(() => {
    setStatus(enable);
  }, [enable]);

  return (
    <span className={clsx("relative flex center", styles.button)}>
      <input
        type={"checkbox"}
        className={"cover-input"}
        checked={status}
        aria-label={label}
        onChange={async () => {
          const next = !status;
          if (await onClick(next)) setStatus(next);
        }}
      />
      <HeartIcon
        className={clsx(styles.heart, { [styles.filled]: status })}
        aria-hidden={true}
      />
    </span>
  );
}
