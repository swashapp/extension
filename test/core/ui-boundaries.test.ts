import { describe, expect, it } from "vitest";

import { countUnanswered, EMPTY_ANSWERS } from "@/utils/profile.util";
import { isValidPrivateKey } from "@/utils/validator.util";

describe("onboarding input and profile decisions", () => {
  it("accepts only a complete hexadecimal private key", () => {
    expect(isValidPrivateKey(`0x${"1".repeat(64)}`)).toBe(true);
    expect(isValidPrivateKey(`0x${"1".repeat(63)}`)).toBe(false);
    expect(isValidPrivateKey(`0x${"g".repeat(64)}`)).toBe(false);
  });

  it("counts missing and empty profile answers", () => {
    expect(countUnanswered({})).toBe(7);
    expect(
      countUnanswered({ ...EMPTY_ANSWERS, birth: "2000", gender: "other" }),
    ).toBe(5);
    expect(
      countUnanswered(
        Object.fromEntries(
          Object.keys(EMPTY_ANSWERS).map((key) => [key, "answered"]),
        ),
      ),
    ).toBe(0);
  });
});
