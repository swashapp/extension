import clsx from "clsx";
import { ReactNode, useContext } from "react";
import { Link, useLocation } from "react-router-dom";

import { DASHBOARD_PATHS } from "@/paths";
import { DashboardContext } from "@/ui/context/dashboard.context";
import { findNavSection } from "@/ui/data/sidebar-links";
import { useSlidingIndicator } from "@/ui/hooks/use-sliding-indicator";

import styles from "./section-title.module.css";

export function SectionTitle(): ReactNode {
  const { pathname } = useLocation();
  const section = findNavSection(pathname);
  const { profileLeft } = useContext(DashboardContext);
  const ref = useSlidingIndicator<HTMLElement>(pathname);

  if (!section) return null;

  return (
    <div className={clsx("flex row wrap align-center", styles.container)}>
      <h1 className={styles.title}>{section.title}</h1>
      {section.pages.length > 1 ? (
        <nav
          key={section.title}
          ref={ref}
          className={clsx("flex row nowrap", styles.switch)}
          aria-label={`${section.title} pages`}
        >
          {section.pages.map((page) => {
            const active = page.route === pathname;
            return (
              <Link
                key={page.route}
                to={page.route}
                className={clsx(styles.option, { [styles.active]: active })}
                aria-current={active ? "page" : undefined}
              >
                {page.title}
                {page.route === DASHBOARD_PATHS.profile &&
                (profileLeft ?? 0) > 0 ? (
                  <span className={clsx("chip", styles.left)}>
                    {profileLeft} left
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}
