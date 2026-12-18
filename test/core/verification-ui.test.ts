import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { CodeInput } from "@/ui/components/code-input/code-input";
import { VerifyCode } from "@/ui/components/verify-code/verify-code";

describe("verification code fields", () => {
  it("renders six labelled numeric fields with one-time-code autofill", () => {
    const html = renderToStaticMarkup(
      createElement(CodeInput, {
        id: "code",
        labelledBy: "code-label",
        onChange: vi.fn(),
      }),
    );
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-labelledby="code-label"');
    expect(html.match(/<input/g)).toHaveLength(6);
    expect(html.match(/inputMode="numeric"/g)).toHaveLength(6);
    expect(html).toContain('id="code"');
    expect(html).toContain('aria-label="Digit 1 of 6"');
    expect(html).toContain('aria-label="Digit 6 of 6"');
    expect(html.match(/autocomplete="one-time-code"/gi)).toHaveLength(1);
  });
});

describe("verification prompt", () => {
  it.each([
    ["person@example.test", "Check your email"],
    ["synthetic phone", "Check your phone"],
  ])(
    "identifies the destination and disables continuation while empty",
    (text, title) => {
      const html = renderToStaticMarkup(
        createElement(VerifyCode, {
          text,
          nextButtonText: "Continue",
          onBack: vi.fn(),
          onNext: vi.fn(),
        }),
      );
      expect(html).toContain(title);
      expect(html).toContain(text);
      expect(html).toMatch(/<button[^>]*disabled[^>]*>[\s\S]*?Continue/);
      expect(html).toContain("Verification code");
    },
  );
});
