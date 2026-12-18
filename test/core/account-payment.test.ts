import {
  getAddress,
  getBytes,
  solidityPackedKeccak256,
  toBeHex,
  verifyMessage,
  zeroPadValue,
} from "ethers";
import { describe, expect, it } from "vitest";

import { VerificationActionType, VerificationType } from "@/enums/api.enum";
import { VoucherStatusEnum } from "@/enums/voucher.enum";
import { WithdrawType } from "@/enums/withdraw.enum";
import { decrypt, pbkdf2 } from "@/utils/security.util";

import { json, requests, route } from "../fakes/network";

import { fakeSwashApi, install } from "./helpers";

async function helpers() {
  fakeSwashApi();
  await install();
  return (await import("@/core/runtime")).getHelpers();
}

const success = (data: unknown) => json({ status: "success", data });

describe("account security", () => {
  it("encrypts a registered wallet and restores it with the same password", async () => {
    const app = await helpers();
    const key = app.wallet.get();
    route("/account/register", () => success({}));
    await app.user.register(
      "test@example.test",
      "synthetic-password",
      "",
      "request",
      "123456",
    );
    const registration = requests.find((request) =>
      request.url.endsWith("/account/register"),
    )!.body;
    expect(registration.data).not.toContain(key);
    expect(registration.password).not.toBe("synthetic-password");
    route("/account/encrypted-data", () =>
      success({ data: registration.data }),
    );
    await app.restore.withPrivateKey(`0x${"2".repeat(64)}`);
    await app.user.getEncryptedData("TEST@example.test", "synthetic-password");
    expect(app.wallet.get()).toBe(key);
  });

  it("rejects an empty password before sending registration", async () => {
    const app = await helpers();
    await expect(
      app.user.register("test@example.test", "", "", "request", "code"),
    ).rejects.toThrow();
    expect(
      requests.some((request) => request.url.endsWith("/account/register")),
    ).toBe(false);
  });

  it("sends verification parameters and propagates rejection", async () => {
    const app = await helpers();
    route("/verification/desktop/register", () =>
      json({ status: "error", message: "verification rejected" }, 400),
    );
    await expect(
      app.user.verify(
        VerificationActionType.REGISTER,
        "challenge",
        VerificationType.EMAIL,
        "test@example.test",
      ),
    ).rejects.toThrow("verification rejected");
    const request = requests.find((entry) =>
      entry.url.endsWith("/verification/desktop/register"),
    )!;
    expect(request.body).toEqual({
      type: "email",
      email: "test@example.test",
      "g-recaptcha-response": "challenge",
    });
  });

  it("does not replace the wallet when encrypted account data is invalid", async () => {
    const app = await helpers();
    const key = app.wallet.get();
    route("/account/encrypted-data", () => success({ data: "invalid" }));
    await expect(
      app.user.getEncryptedData("test@example.test", "synthetic-password"),
    ).rejects.toThrow();
    expect(app.wallet.get()).toBe(key);
  });

  it("signs the merge amount and previously withdrawn amount", async () => {
    const app = await helpers();
    route("/account/merge", () => success({}));
    await app.user.merge("125", "20");
    const body = requests.find((request) =>
      request.url.endsWith("/account/merge"),
    )!.body;
    const { UserApi } = await import("@/core/data/apis/user.api");
    const message =
      UserApi.v3_vault_address +
      zeroPadValue(toBeHex(125), 32).slice(2) +
      getAddress(UserApi.v2_contract_address).slice(2) +
      zeroPadValue(toBeHex(20), 32).slice(2);
    expect(body).toMatchObject({
      wallet: app.wallet.getAddress(),
      amount: "125",
    });
    expect(verifyMessage(getBytes(message), body.signature)).toBe(
      app.wallet.getAddress(),
    );
  });

  it("does not send a merge with a non-integer amount", async () => {
    const app = await helpers();
    await expect(app.user.merge("invalid", "0")).rejects.toThrow();
    expect(
      requests.some((request) => request.url.endsWith("/account/merge")),
    ).toBe(false);
  });

  it.each([
    ["resetPassword", "/account/reset-password"],
    ["resetWallet", "/account/reset-wallet"],
  ] as const)(
    "encrypts wallet and sends verification for %s",
    async (method, path) => {
      const app = await helpers();
      route(path, () => success({}));
      await app.user[method](
        "test@example.test",
        "synthetic-password",
        "request",
        "123456",
      );
      const body = requests.find((request) => request.url.endsWith(path))!.body;
      expect(body).toMatchObject({
        type: "email",
        request_id: "request",
        code: "123456",
      });
      const key = pbkdf2("synthetic-password", "test@example.test", 6000);
      expect(decrypt(body.data, key) === (await app.wallet.get())).toBe(true);
      expect(body.password).not.toBe("synthetic-password");
    },
  );

  it("sends a phone verification code and propagates rejection", async () => {
    const app = await helpers();
    route("/info/verified", () =>
      json({ status: "error", message: "invalid code" }, 400),
    );
    await expect(
      app.user.updateVerifiedInfo("request", "123456"),
    ).rejects.toThrow("invalid code");
    expect(
      requests.find((request) => request.url.endsWith("/info/verified"))!.body,
    ).toEqual({
      type: "phone",
      request_id: "request",
      code: "123456",
    });
  });
});

describe("crypto withdrawal", () => {
  it("signs the requested amount and destination and sends them to the payment API", async () => {
    const app = await helpers();
    const receiver = `0x${"3".repeat(40)}`;
    const token = `0x${"4".repeat(40)}`;
    route("/payment/v1/auth/withdraw", () => success(true));
    await expect(
      app.payment.withdrawByCrypto(receiver, 1.25, 100, token),
    ).resolves.toBe(true);
    const body = requests.find((request) =>
      request.url.endsWith("/payment/v1/auth/withdraw"),
    )!.body;
    expect(body).toMatchObject({
      withdrawType: WithdrawType.Normal,
      receiver,
      withdrawAmount: 1.25,
      targetNetworkId: 100,
      targetToken: token,
      validityTime: 36000,
    });
    const digest = solidityPackedKeccak256(
      [
        "uint256",
        "address",
        "address",
        "uint256",
        "uint256",
        "address",
        "uint256",
        "uint256",
      ],
      [
        WithdrawType.Normal,
        body.userWallet,
        receiver,
        1250000000000000000n,
        100,
        token,
        body.withdrawTime,
        body.validityTime,
      ],
    );
    expect(verifyMessage(getBytes(digest), body.userSignature)).toBe(
      app.wallet.getAddress(),
    );
  });

  it("propagates a rejected withdrawal", async () => {
    const app = await helpers();
    route("/payment/v1/auth/withdraw", () =>
      json({ status: "error", message: "withdrawal rejected" }, 400),
    );
    await expect(
      app.payment.withdrawByCrypto(
        `0x${"3".repeat(40)}`,
        1,
        100,
        `0x${"4".repeat(40)}`,
      ),
    ).rejects.toThrow("withdrawal rejected");
  });
});

describe("gift-card withdrawals", () => {
  it.each([false, true])(
    "signs gift-card request with voucher=%s",
    async (withVoucher) => {
      const app = await helpers();
      const path = withVoucher
        ? "/gift-card/link-with-voucher"
        : "/gift-card/link";
      route(path, () => success("synthetic-link"));
      const voucher = {
        id: 42,
        amount: "1.25",
        wallet: "",
        createdDate: 0,
        updateDate: 0,
        status: VoucherStatusEnum.ACTIVE,
      };
      const result = withVoucher
        ? await app.payment.withdrawByVoucher(voucher, "example")
        : await app.payment.withdrawByGiftCard(1.25, "example");
      expect(result).toBe("synthetic-link");
      const body = requests.find((request) => request.url.endsWith(path))!.body;
      expect(body).toMatchObject({
        amount: 1.25,
        company: "example",
        validityTime: 36000,
        ...(withVoucher ? { voucherId: 42 } : {}),
      });
      const types = [
        "uint256",
        "address",
        "uint256",
        "string",
        ...(withVoucher ? ["uint256"] : []),
        "uint256",
        "uint256",
      ];
      const values = [
        withVoucher ? WithdrawType.GiftCardVoucher : WithdrawType.GiftCard,
        body.userWallet,
        1250000000000000000n,
        "example",
        ...(withVoucher ? [42] : []),
        body.withdrawTime,
        body.validityTime,
      ];
      expect(
        verifyMessage(
          getBytes(solidityPackedKeccak256(types, values)),
          body.userSignature,
        ),
      ).toBe(app.wallet.getAddress());
    },
  );

  // The company is a brand name, so it is always signed as text, even when
  // it looks like a number or is blank.
  it.each(["123", ""])("signs the company %j as text", async (company) => {
    const app = await helpers();
    route("/gift-card/link", () => success("synthetic-link"));
    await app.payment.withdrawByGiftCard(1.25, company);
    const body = requests.find((request) =>
      request.url.endsWith("/gift-card/link"),
    )!.body;
    const digest = solidityPackedKeccak256(
      ["uint256", "address", "uint256", "string", "uint256", "uint256"],
      [
        WithdrawType.GiftCard,
        body.userWallet,
        1250000000000000000n,
        company,
        body.withdrawTime,
        body.validityTime,
      ],
    );
    expect(verifyMessage(getBytes(digest), body.userSignature)).toBe(
      app.wallet.getAddress(),
    );
  });

  it("propagates a gift-card provider error", async () => {
    const app = await helpers();
    route("/gift-card/link", () =>
      json({ status: "error", message: "redemption rejected" }, 400),
    );
    await expect(app.payment.withdrawByGiftCard(1, "example")).rejects.toThrow(
      "redemption rejected",
    );
  });
});

describe("donations", () => {
  it("signs the donation amount and destination", async () => {
    const app = await helpers();
    const receiver = `0x${"3".repeat(40)}`;
    route("/payment/v1/auth/donate", () => success(true));
    await expect(app.payment.donate(receiver, 1.25)).resolves.toBe(true);
    const body = requests.find((request) =>
      request.url.endsWith("/payment/v1/auth/donate"),
    )!.body;
    expect(body).toMatchObject({
      withdrawType: WithdrawType.Donation,
      receiver,
      withdrawAmount: 1.25,
      validityTime: 36000,
    });
    const digest = solidityPackedKeccak256(
      ["uint256", "address", "address", "uint256", "uint256", "uint256"],
      [
        WithdrawType.Donation,
        body.userWallet,
        receiver,
        1250000000000000000n,
        body.withdrawTime,
        body.validityTime,
      ],
    );
    expect(verifyMessage(getBytes(digest), body.userSignature)).toBe(
      app.wallet.getAddress(),
    );
  });
});
