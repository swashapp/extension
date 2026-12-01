import clsx from "clsx";
import { ReactNode } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { SupportingArt } from "@/ui/components/art/supporting-art";
import { Button } from "@/ui/components/button/button";
import { EarnMoreItems } from "@/ui/data/earn-more-items";

import styles from "./earn-more.module.css";

// Each way to earn has an object colour or mint (ADR 0026).
const TONES = ["is-pink", "is-lilac", "is-mint", "is-pink"];

export function EarnMore(): ReactNode {
  return (
    <div className={"board"}>
      {EarnMoreItems.map(({ title, subtitle, action, scene, link }, index) => {
        const external = link.startsWith("http");
        const id = `earn-more-${index}`;

        return (
          <section
            key={id}
            className={clsx(
              "surface-card span-6",
              TONES[index % 4],
              styles.card,
            )}
            aria-labelledby={id}
          >
            <div className={clsx("flex col gap16", styles.text)}>
              <div className={"flex col gap4"}>
                <h2 id={id} className={"card-title"}>
                  {title}
                </h2>
                <p>{subtitle}</p>
              </div>
              <div>
                <Button
                  text={action}
                  color={ButtonColors.PRIMARY}
                  link={{ url: link, external, newTab: external }}
                />
              </div>
            </div>
            <div className={styles.art}>
              <SupportingArt scene={scene} />
            </div>
          </section>
        );
      })}
    </div>
  );
}
