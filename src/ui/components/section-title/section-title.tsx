import clsx from "clsx";
import { ReactNode, useContext, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import { DASHBOARD_PATHS } from "@/paths";
import { DashboardContext } from "@/ui/context/dashboard.context";
import { findNavSection } from "@/ui/data/sidebar-links";
import { useSlidingIndicator } from "@/ui/hooks/use-sliding-indicator";

import styles from "./section-title.module.css";

// The title block rises in once per load, like the website's hero
// (ADR 0042); later page changes cross-fade instead.
let entered = false;

export function SectionTitle(): ReactNode {
  const { pathname } = useLocation();
  const section = findNavSection(pathname);
  const { profileLeft } = useContext(DashboardContext);
  const ref = useSlidingIndicator<HTMLElement>(pathname);
  // Drop the class once the last part has risen, so the page switch, which
  // remounts with each section, does not rise again.
  const [enter, setEnter] = useState(!entered);
  useEffect(() => {
    entered = true;
  }, []);

  if (!section) return null;

  return (
    <div
      className={clsx("flex row wrap align-center", styles.container, {
        "rise-enter": enter,
      })}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget.lastElementChild)
          setEnter(false);
      }}
    >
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
