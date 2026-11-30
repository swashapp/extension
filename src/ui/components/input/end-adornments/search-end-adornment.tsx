import { ReactNode } from "react";

import { EndAdornment } from "@/ui/components/input/end-adornments/end-adornment";
import SearchIcon from "~/images/icons/search.svg?react";

import styles from "./end-adornment.module.css";

export function SearchEndAdornment(): ReactNode {
  return (
    <EndAdornment>
      <span className={styles.icon}>
        <SearchIcon aria-hidden={true} />
      </span>
    </EndAdornment>
  );
}
