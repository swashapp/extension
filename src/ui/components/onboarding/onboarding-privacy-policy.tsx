import clsx from "clsx";
import { ReactNode, useContext, useState } from "react";

import { WEBSITE_URLs } from "@/paths";
import { Checkbox } from "@/ui/components/checkbox/checkbox";
import { NavigationButtons } from "@/ui/components/navigation-buttons/navigation-buttons";
import { OnboardingPage } from "@/ui/components/onboarding/onboarding-page";
import { OnboardingContext } from "@/ui/context/onboarding.context";
import QuestionIcon from "~/images/icons/question.svg?react";
import SearchIcon from "~/images/icons/search.svg?react";
import ShieldIcon from "~/images/icons/shield.svg?react";

import styles from "./onboarding-privacy-policy.module.css";

// The same terms as before, in three short points (ADR 0011).
const POINTS = [
  {
    tone: styles.mint,
    icon: <ShieldIcon />,
    title: "How Swash works",
    text: "Swash captures your data and sells it on your behalf, so you receive your share of the value it generates.",
  },
  {
    tone: styles.yellow,
    icon: <SearchIcon />,
    title: "What Swash collects",
    text: "Clickstream, search, and some personal data. The full list of data points is in the Privacy Policy.",
  },
  {
    tone: styles.lilac,
    icon: <QuestionIcon />,
    title: "Find these again",
    text: "The Privacy Policy and Terms of Service are always in Help and on the Swash website.",
  },
];

export function OnboardingPrivacyPolicy(): ReactNode {
  const { next, back } = useContext(OnboardingContext);
  const [accept, setAccept] = useState<boolean>(false);

  return (
    <OnboardingPage
      title={"Before you start"}
      intro={
        <>
          Read the{" "}
          <a
            className={"inline-link"}
            href={WEBSITE_URLs.terms}
            target={"_blank"}
            rel={"noreferrer"}
          >
            Terms of Service
          </a>{" "}
          and the{" "}
          <a
            className={"inline-link"}
            href={WEBSITE_URLs.privacy}
            target={"_blank"}
            rel={"noreferrer"}
          >
            Privacy Policy
          </a>{" "}
          so you know what to expect when using Swash.
        </>
      }
      navigation={
        <NavigationButtons
          onBack={() => back()}
          onNext={() => (accept ? next() : undefined)}
          nextButtonText={"Continue"}
          disableNext={!accept}
        />
      }
    >
      <ul className={styles.points}>
        {POINTS.map((point) => (
          <li key={point.title} className={styles.point}>
            <span className={clsx(styles.icon, point.tone)} aria-hidden={true}>
              {point.icon}
            </span>
            <span className={"flex col gap4"}>
              <span className={"bold"}>{point.title}</span>
              <span className={"small muted"}>{point.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <Checkbox
        checked={accept}
        onChange={() => {
          setAccept(!accept);
        }}
        label={
          <p>
            I have read the Privacy Policy and Terms of Service and I agree.
          </p>
        }
      />
    </OnboardingPage>
  );
}
