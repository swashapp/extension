import clsx from "clsx";
import { ReactNode, useContext } from "react";
import { Link, useLocation } from "react-router-dom";

import { DASHBOARD_PATHS } from "@/paths";
import { DashboardContext } from "@/ui/context/dashboard.context";
import { findNavSection, NavSections } from "@/ui/data/sidebar-links";
import { useSlidingIndicator } from "@/ui/hooks/use-sliding-indicator";

import styles from "./tab-bar.module.css";

export function TabBar(): ReactNode {
  const { pathname } = useLocation();
  // The lit tab comes from the address. On a sub-page the parent tab is lit.
  const current = findNavSection(pathname);
  const { account, profileLeft } = useContext(DashboardContext);
  // Yellow dot: the phone is not verified or the profile is incomplete.
  const accountNeedsYou =
    (!!account.wallet && !account.is_verified) || (profileLeft ?? 0) > 0;
  const ref = useSlidingIndicator<HTMLElement>(current?.title ?? "");

  return (
    <nav
      ref={ref}
      className={clsx("flex row nowrap", styles.container)}
      aria-label={"Swash"}
    >
      {NavSections.map((section) => {
        const Icon = section.icon;
        const active = section === current;
        const exact = section.pages[0].route === pathname;
        const needsYou =
          accountNeedsYou &&
          section.pages.some((page) => page.route === DASHBOARD_PATHS.settings);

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
            {needsYou ? (
              <>
                <i className={styles.dot} aria-hidden={true} />
                <span className={"sr-only"}>, needs your attention</span>
              </>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
