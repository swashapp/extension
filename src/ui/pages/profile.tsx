import { ReactNode, useContext } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { Button } from "@/ui/components/button/button";
import { PageAd } from "@/ui/components/page-ad/page-ad";
import { ProfileQuestions } from "@/ui/components/profile-questions/profile-questions";
import { DashboardContext } from "@/ui/context/dashboard.context";

import styles from "./profile.module.css";

// Draft wording from the approved design; the owner reviews it before release.
const WHY = [
  {
    title: "A group, not you",
    text: "Buyers see broad groups, never your name or email.",
  },
  {
    title: "It gives your data value",
    text: "Data is worth more when buyers know the group it comes from.",
  },
  {
    title: "You stay in control",
    text: "You can change an answer at any time.",
  },
];

export function Profile(): ReactNode {
  const { refreshProfile } = useContext(DashboardContext);

  return (
    <div className={"board"}>
      <section
        className={"surface-card span-8 flex col gap24"}
        aria-labelledby={"profile-questions"}
      >
        <ProfileQuestions
          highlight
          header={({ left }) => (
            <div className={"card-head"}>
              <h2 id={"profile-questions"} className={"card-title"}>
                Seven questions about you
              </h2>
              {left > 0 ? (
                <span className={"chip"}>
                  {left} {left === 1 ? "question" : "questions"} left
                </span>
              ) : (
                <span className={"chip is-done"}>All answered</span>
              )}
            </div>
          )}
          footer={({ save, saving, complete }) => (
            <div>
              <Button
                text={"Save profile"}
                color={ButtonColors.PRIMARY}
                loading={saving}
                disabled={!complete}
                onClick={async () => {
                  if (await save()) await refreshProfile();
                }}
              />
            </div>
          )}
        />
      </section>

      <div className={"stack span-4"}>
        <section
          className={"surface-card flex col gap16"}
          aria-labelledby={"profile-why"}
        >
          <h2 id={"profile-why"} className={"card-title"}>
            Why Swash asks
          </h2>
          <ul className={styles.why}>
            {WHY.map(({ title, text }) => (
              <li key={title} className={"flex col gap4"}>
                <h3 className={styles.whyTitle}>{title}</h3>
                <p className={"muted"}>{text}</p>
              </li>
            ))}
          </ul>
        </section>
        <PageAd />
      </div>
    </div>
  );
}
