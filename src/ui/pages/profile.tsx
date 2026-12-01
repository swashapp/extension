import clsx from "clsx";
import { ReactNode, useContext } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { SupportingArt } from "@/ui/components/art/supporting-art";
import { Button } from "@/ui/components/button/button";
import { ProfileQuestions } from "@/ui/components/profile-questions/profile-questions";
import { DashboardContext } from "@/ui/context/dashboard.context";

import styles from "./profile.module.css";

const QUESTIONS = 7;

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
  const { profileLeft, refreshProfile } = useContext(DashboardContext);
  const answered = QUESTIONS - (profileLeft ?? QUESTIONS);
  const done = profileLeft === 0;

  return (
    <div className={"board"}>
      {profileLeft === undefined ? null : (
        <section
          className={clsx("surface-card", styles.progress, {
            "is-attn": !done,
            "is-mint": done,
          })}
          aria-labelledby={"profile-progress"}
        >
          <div className={"flex col gap12"}>
            <h2 id={"profile-progress"} className={"card-title"}>
              {done ? null : (
                <span className={"attn-mark"} aria-hidden={true} />
              )}
              {done ? "Your profile is complete" : "Finish your profile"}
            </h2>
            <p>
              {done
                ? "Thank you. You can change an answer at any time."
                : `Answer ${profileLeft} short ${
                    profileLeft === 1 ? "question" : "questions"
                  } so buyers can value your data. It takes about a minute.`}
            </p>
            <div
              className={styles.bar}
              role={"progressbar"}
              aria-label={"Questions answered"}
              aria-valuemin={0}
              aria-valuemax={QUESTIONS}
              aria-valuenow={answered}
            >
              <i style={{ width: `${(answered / QUESTIONS) * 100}%` }} />
            </div>
            <p className={"small"}>
              {answered} of {QUESTIONS} answered
            </p>
          </div>
          <div className={clsx("card-art", styles.art)} aria-hidden={true}>
            <SupportingArt scene={"human"} />
          </div>
        </section>
      )}

      <section
        className={"surface-card span-8 flex col gap24"}
        aria-labelledby={"profile-questions"}
      >
        <ProfileQuestions
          highlight
          header={() => (
            <h2 id={"profile-questions"} className={"card-title"}>
              Seven questions about you
            </h2>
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
          className={"surface-card is-lilac flex col gap16"}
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
      </div>
    </div>
  );
}
