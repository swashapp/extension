import { describe, expect, it } from "vitest";

import { pageFor } from "./harness";

describe("verification", () => {
  it("enables continuation only after a complete code and submits it", async () => {
    const page = await pageFor();
    try {
      const next = page.getByRole("button", { name: "Continue" });
      expect(await next.isDisabled()).toBe(true);
      await page.getByLabel("Digit 1 of 6").fill("123456");
      expect(await next.isEnabled()).toBe(true);
      await next.click();
      expect(await page.locator("output").textContent()).toBe("123456");
    } finally {
      await page.close();
    }
  });

  it("keeps continuation disabled after a partial code", async () => {
    const page = await pageFor();
    try {
      await page.getByLabel("Digit 1 of 6").fill("1");
      await page.getByLabel("Digit 2 of 6").fill("2");
      expect(
        await page.getByRole("button", { name: "Continue" }).isDisabled(),
      ).toBe(true);
      expect(await page.locator("output").textContent()).toBe("");
    } finally {
      await page.close();
    }
  });

  it("accepts a pasted code and removes non-digit characters", async () => {
    const page = await pageFor();
    try {
      await page.getByLabel("Digit 1 of 6").evaluate((input) => {
        const data = new DataTransfer();
        data.setData("text", "12 34-56");
        input.dispatchEvent(
          new ClipboardEvent("paste", {
            clipboardData: data,
            bubbles: true,
            cancelable: true,
          }),
        );
      });
      await page.getByRole("button", { name: "Continue" }).click();
      expect(await page.locator("output").textContent()).toBe("123456");
    } finally {
      await page.close();
    }
  });
});

describe("backup restore", () => {
  it("requires a complete key before restoring it", async () => {
    const page = await pageFor("#restore");
    try {
      await page.getByRole("button", { name: "Paste private key" }).click();
      const input = page.getByLabel("Enter your private key below:");
      const restore = page.getByRole("button", {
        name: "Restore",
        exact: true,
      });
      await input.fill("short");
      expect(await restore.isDisabled()).toBe(true);
      const key = `0x${"1".repeat(64)}`;
      await input.fill(key);
      await restore.click();
      await page.getByText("Restored", { exact: true }).waitFor();
      expect(
        await page.evaluate(
          () => (window as Window & { __uiCalls?: string[] }).__uiCalls?.length,
        ),
      ).toBe(1);
    } finally {
      await page.close();
    }
  });
  it.each([false, true])(
    "advances only when restore succeeds (failure=%s)",
    async (failure) => {
      const page = await pageFor("#restore", failure);
      try {
        await page.locator('input[type="file"]').setInputFiles({
          name: "synthetic.json",
          mimeType: "application/json",
          buffer: Buffer.from('{"synthetic":true}'),
        });
        await page.waitForFunction(
          () =>
            (window as Window & { __uiCalls?: string[] }).__uiCalls?.length ===
            1,
        );
        expect(
          await page.evaluate(
            () => (window as Window & { __uiCalls?: string[] }).__uiCalls,
          ),
        ).toEqual(['{"synthetic":true}']);
        if (failure)
          await page
            .getByText("Synthetic restore error", { exact: true })
            .waitFor();
        if (!failure)
          await page.getByText("Restored", { exact: true }).waitFor();
        const advanced = await page
          .getByText("Restored", { exact: true })
          .count();
        expect(advanced).toBe(failure ? 0 : 1);
      } finally {
        await page.close();
      }
    },
  );
});

describe("privacy controls", () => {
  it("adds and removes a protected word", async () => {
    const page = await pageFor("#data");
    try {
      const section = page.getByRole("region", { name: "Hidden words" });
      await section.getByLabel("Word or number").fill("synthetic-word");
      await section.getByRole("button", { name: "Add" }).click();
      await section
        .getByRole("button", { name: "Remove synthetic-word" })
        .waitFor();
      await section
        .getByRole("button", { name: "Remove synthetic-word" })
        .click();
      await section
        .getByRole("button", { name: "Remove synthetic-word" })
        .waitFor({ state: "detached" });
      expect(
        await page.evaluate(
          () =>
            (window as Window & { __uiPrivacyCalls?: string[] })
              .__uiPrivacyCalls,
        ),
      ).toEqual(["addMask:synthetic-word", "removeMask:synthetic-word"]);
    } finally {
      await page.close();
    }
  });

  it("validates and adds an excluded site", async () => {
    const page = await pageFor("#data");
    try {
      const section = page.getByRole("region", { name: "Excluded sites" });
      const input = section.getByLabel("Site address");
      await input.fill("not a site");
      expect(
        await section.getByRole("button", { name: "Add" }).isDisabled(),
      ).toBe(true);
      await input.fill("example.test");
      await section.getByRole("button", { name: "Add" }).click();
      await section
        .getByRole("button", { name: "Remove example.test" })
        .waitFor();
      expect(
        await page.evaluate(
          () =>
            (window as Window & { __uiPrivacyCalls?: string[] })
              .__uiPrivacyCalls,
        ),
      ).toEqual(["addFilter:https://example.test/"]);
    } finally {
      await page.close();
    }
  });

  it("does not show a protected word when saving it fails", async () => {
    const page = await pageFor("#data", false, true);
    try {
      const section = page.getByRole("region", { name: "Hidden words" });
      await section.getByLabel("Word or number").fill("synthetic-word");
      await section.getByRole("button", { name: "Add" }).click();
      await page
        .getByText("Synthetic privacy error", { exact: true })
        .waitFor();
      expect(
        await section
          .getByRole("button", { name: "Remove synthetic-word" })
          .count(),
      ).toBe(0);
    } finally {
      await page.close();
    }
  });

  it("updates the collection switch in the dashboard context", async () => {
    const page = await pageFor("#data");
    try {
      const control = page.getByRole("checkbox", {
        name: "Swash collects data",
      });
      expect(await control.isChecked()).toBe(true);
      await control.uncheck();
      await page.getByRole("heading", { name: "Swash is off" }).waitFor();
      expect(await control.isChecked()).toBe(false);
    } finally {
      await page.close();
    }
  });
});
