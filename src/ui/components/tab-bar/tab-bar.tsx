import clsx from "clsx";
import { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";

import { findNavSection, NavSections } from "@/ui/data/sidebar-links";

import styles from "./tab-bar.module.css";

export function TabBar(): ReactNode {
  const { pathname } = useLocation();
  // The lit tab comes from the address. On a sub-page the parent tab is lit.
  const current = findNavSection(pathname);

  return (
    <nav
      className={clsx("flex row nowrap", styles.container)}
      aria-label={"Swash"}
    >
      {NavSections.map((section) => {
        const Icon = section.icon;
        const active = section === current;
        const exact = section.pages[0].route === pathname;

        return (
          <Link
            key={section.title}
            to={section.pages[0].route}
            className={clsx(styles.item, { [styles.active]: active })}
            aria-current={active ? (exact ? "page" : "true") : undefined}
          >
            {Icon ? <Icon className={styles.icon} aria-hidden={true} /> : null}
            <span className={clsx(styles.label, styles.long)}>
              {section.title}
            </span>
            <span className={clsx(styles.label, styles.short)}>
              {section.shortTitle}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
