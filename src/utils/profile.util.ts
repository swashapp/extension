import { GetAdditionalInfoRes } from "@/types/api/info.type";

// The seven profile questions, all unanswered. A plain module, so the
// dashboard shell can count answers without loading the form (ADR 0036).
export const EMPTY_ANSWERS: GetAdditionalInfoRes = {
  birth: "",
  gender: "",
  marital: "",
  household: "",
  employment: "",
  income: "",
  industry: "",
};

// How many of the seven questions have no answer.
export function countUnanswered(
  answers: Partial<GetAdditionalInfoRes>,
): number {
  return (Object.keys(EMPTY_ANSWERS) as (keyof GetAdditionalInfoRes)[]).filter(
    (key) => !answers[key],
  ).length;
}
