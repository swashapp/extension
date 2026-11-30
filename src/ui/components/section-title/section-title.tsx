import clsx from "clsx";
import { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";

import { findNavSection } from "@/ui/data/sidebar-links";

import styles from "./section-title.module.css";

export function SectionTitle(): ReactNode {
  const { pathname } = useLocation();
  const section = findNavSection(pathname);

  if (!section) return null;

  return (
    <div className={clsx("flex row wrap align-center", styles.container)}>
      <h1 className={styles.title}>{section.title}</h1>
      {section.pages.length > 1 ? (
        <nav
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
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}
