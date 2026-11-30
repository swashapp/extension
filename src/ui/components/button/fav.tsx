import { Checkbox } from "@mui/material";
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
  onClick: (e: boolean) => void;
}): ReactNode {
  const [status, setStatus] = useState(enable);

  // Favourites load after the card; follow the loaded value.
  useEffect(() => {
    setStatus(enable);
  }, [enable]);

  return (
    <Checkbox
      className={styles.button}
      disableRipple
      checked={status}
      inputProps={{ "aria-label": label }}
      onClick={() => {
        onClick(!status);
        setStatus(!status);
      }}
      icon={<HeartIcon className={styles.heart} aria-hidden={true} />}
      checkedIcon={
        <HeartIcon
          className={clsx(styles.heart, styles.filled)}
          aria-hidden={true}
        />
      }
    />
  );
}
