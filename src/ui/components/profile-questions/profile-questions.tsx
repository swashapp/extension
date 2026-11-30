import clsx from "clsx";
import { ReactNode, useCallback, useEffect, useMemo, useState } from "react";

import { SystemMessage } from "@/enums/message.enum";
import { helper } from "@/helper";
import { GetAdditionalInfoRes, GetAvailableInfo } from "@/types/api/info.type";
import { Select } from "@/ui/components/input/select";
import { toastMessage } from "@/ui/components/toast/toast-message";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";

import styles from "./profile-questions.module.css";

type Answers = GetAdditionalInfoRes;

const EMPTY: Answers = {
  birth: "",
  gender: "",
  marital: "",
  household: "",
  employment: "",
  income: "",
  industry: "",
};

// How many of the seven questions have no answer.
export function countUnanswered(answers: Partial<Answers>): number {
  return (Object.keys(EMPTY) as (keyof Answers)[]).filter(
    (key) => !answers[key],
  ).length;
}

// The seven profile questions, used by the Profile page and onboarding.
// `footer` renders the actions; `save` resolves to true when it saved.
type QuestionsState = {
  save: () => Promise<boolean>;
  saving: boolean;
  complete: boolean;
  left: number;
};

export function ProfileQuestions({
  highlight,
  header,
  footer,
}: {
  highlight?: boolean;
  header?: (props: QuestionsState) => ReactNode;
  footer: (props: QuestionsState) => ReactNode;
}): ReactNode {
  const { safeRun } = useErrorHandler();

  const [data, setData] = useState<GetAvailableInfo>({
    birth: { min: 0, max: 0 },
    gender: [],
    marital: [],
    household: [],
    employment: [],
    industry: [],
    income: [],
  });
  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    safeRun(async () => {
      setData(await helper("user").getAvailableAdditionalInfo());
    }).then();
  }, [safeRun]);

  useEffect(() => {
    safeRun(async () => {
      const info = await helper("user").getAdditionalInfo();
      setAnswers({
        ...EMPTY,
        ...info,
        birth: info.birth ? `${info.birth}` : "",
      });
    }).then();
  }, [safeRun]);

  const left = useMemo(() => countUnanswered(answers), [answers]);

  const save = useCallback(async () => {
    let saved = false;
    await safeRun(
      async () => {
        setSaving(true);
        await helper("user").updateAdditionalInfo(
          +answers.birth,
          answers.gender,
          answers.marital,
          answers.household,
          answers.employment,
          answers.income,
          answers.industry,
        );
        toastMessage("success", SystemMessage.SUCCESSFULLY_UPDATED_PROFILE);
        saved = true;
      },
      {
        finally: () => {
          setSaving(false);
        },
      },
    );
    return saved;
  }, [answers, safeRun]);

  const field = (
    key: keyof Answers,
    label: string,
    items: { value: string; display: string }[],
    wide = false,
  ) => (
    <div
      className={clsx({
        [styles.wide]: wide,
        [styles.unanswered]: highlight && !answers[key],
      })}
    >
      <Select
        label={label}
        value={answers[key]}
        items={items}
        onChange={(e) =>
          setAnswers((prev) => ({ ...prev, [key]: e.target.value as string }))
        }
      />
    </div>
  );

  const state = { save, saving, complete: left === 0, left };

  return (
    <>
      {header ? header(state) : null}
      <div className={styles.fields}>
        {field(
          "birth",
          "Birth year",
          Array.from(
            { length: data.birth.max - data.birth.min + 1 },
            (_, i) => ({
              value: `${data.birth.max - i}`,
              display: `${data.birth.max - i}`,
            }),
          ),
        )}
        {field("gender", "Gender", data.gender)}
        {field("marital", "Marital status", data.marital)}
        {field("household", "Household size", data.household)}
        {field("employment", "Employment status", data.employment)}
        {field("income", "Income", data.income)}
        {field("industry", "Occupational industry", data.industry, true)}
      </div>
      {footer(state)}
    </>
  );
}
