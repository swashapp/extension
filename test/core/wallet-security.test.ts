import {
  encryptKeystoreJsonSync,
  getBytes,
  solidityPacked,
  verifyMessage,
  Wallet,
} from "ethers";
import { decodeToken, TokenVerifier } from "jsontokens";
import { describe, expect, it } from "vitest";

import { BaseError } from "@/base-error";
import { HashAlgorithm } from "@/enums/security.enum";
import { getLegacyWallet } from "@/utils/backup.util";
import { Base64url } from "@/utils/encoding.util";
import { decrypt, encrypt, hash, pbkdf2 } from "@/utils/security.util";
import {
  createOrLoadWallet,
  signV2WithdrawCheck,
  signWithES256K,
} from "@/utils/wallet.util";
import { getSolidityType } from "@/utils/web3.util";

// Every key here is generated for the test and never leaves it.

describe("base64url encoding", () => {
  it("round-trips bytes that use the URL-unsafe base64 characters", () => {
    const bytes = Buffer.from([0xfb, 0xff, 0xbf, 0x00, 0x3e, 0x3f]);
    const text = Base64url.encode(bytes);
    expect(text).not.toMatch(/[+/]/);
    expect(Base64url.decode(text)).toEqual(bytes);
  });

  it("decodes text without padding", () => {
    expect(Base64url.decode("YWJj").toString()).toBe("abc");
    expect(Base64url.decode("YWI").toString()).toBe("ab");
  });
});

describe("hashing and key derivation", () => {
  it("hashes with the named algorithm", () => {
    expect(hash(HashAlgorithm.SHA256, "abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("derives a stable 32-byte key that depends on salt and iterations", () => {
    const key = pbkdf2("synthetic-password", "person@example.test", 6000);
    expect(pbkdf2("synthetic-password", "person@example.test", 6000)).toBe(key);
    expect(Base64url.decode(key)).toHaveLength(32);
    expect(pbkdf2("synthetic-password", "person@example.test", 6001)).not.toBe(
      key,
    );
    expect(pbkdf2("synthetic-password", "other@example.test", 6000)).not.toBe(
      key,
    );
    expect(pbkdf2("other-password", "person@example.test", 6000)).not.toBe(key);
  });

  // Changed output would lock users out of their encrypted wallets.
  it("derives the same key as Node's own PBKDF2", async () => {
    const expected = "Yl1d3aoZYuZabcE0nhqR8UsPyvoCr0PEBFua0b1hfWo=";
    expect(pbkdf2("Correct Horse 1!", "user@example.com", 6000)).toBe(expected);

    // Node resolves pbkdf2 to native crypto; the extension bundles this file.
    // @ts-expect-error The browser entry has no type declarations.
    const browser = await import("pbkdf2/browser.js");
    const key = browser.pbkdf2Sync(
      "Correct Horse 1!",
      hash(HashAlgorithm.SHA256, "user@example.com"),
      6000,
      32,
      HashAlgorithm.SHA512,
    );
    expect(Base64url.encode(key)).toBe(expected);
  });
});

describe("private key encryption", () => {
  const key = pbkdf2("synthetic-password", "person@example.test", 6000);
  const otherKey = pbkdf2("wrong-password", "person@example.test", 6000);
  const secret = Wallet.createRandom().privateKey;

  it("decrypts what it encrypted", () => {
    const data = encrypt(secret, key);
    expect(data).not.toContain(secret.slice(2));
    expect(decrypt(data, key)).toBe(secret);
    expect(decrypt(encrypt("unicode ✓ متن", key), key)).toBe("unicode ✓ متن");
  });

  it("refuses to decrypt with another key without revealing the secret", () => {
    const data = encrypt(secret, key);
    let error: unknown;
    try {
      decrypt(data, otherKey);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(Error);
    expect(String((error as Error).message)).not.toContain(secret.slice(2));
  });

  it("refuses a corrupted ciphertext", () => {
    expect(() => decrypt("not-a-ciphertext", key)).toThrow();
  });
});

describe("wallet loading", () => {
  it("loads a wallet from a private key", () => {
    const source = Wallet.createRandom();
    expect(createOrLoadWallet({ privateKey: source.privateKey }).address).toBe(
      source.address,
    );
  });

  it("rejects a malformed private key", () => {
    expect(() => createOrLoadWallet({ privateKey: "0x1234" })).toThrow();
    expect(() =>
      createOrLoadWallet({ privateKey: `0x${"g".repeat(64)}` }),
    ).toThrow();
  });

  it("creates a new random wallet when given nothing", () => {
    const first = createOrLoadWallet({});
    const second = createOrLoadWallet({});
    expect(first.address).not.toBe(second.address);
  });

  it("loads an encrypted wallet only with its password", () => {
    const source = Wallet.createRandom();
    const data = encryptKeystoreJsonSync(
      { address: source.address, privateKey: source.privateKey },
      "synthetic-password",
      { scrypt: { N: 1 << 4 } },
    );
    expect(
      createOrLoadWallet({
        encrypted: { data, password: "synthetic-password" },
      }).address,
    ).toBe(source.address);

    let error: unknown;
    try {
      createOrLoadWallet({ encrypted: { data, password: "wrong-password" } });
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(Error);
    const message = String((error as Error).message);
    expect(message).not.toContain(source.privateKey.slice(2));
    expect(message).not.toContain("wrong-password");
  });
});

describe("wallet signatures", () => {
  it("signs a token that verifies with the wallet's public key", () => {
    const wallet = Wallet.createRandom();
    const payload = { timestamp: 1700000000000, device_key: "synthetic" };
    const token = signWithES256K(wallet, payload);

    const publicKey = wallet.signingKey.compressedPublicKey.slice(2);
    expect(new TokenVerifier("ES256K", publicKey).verify(token)).toBe(true);
    expect(decodeToken(token).payload).toEqual(payload);
    expect(token).not.toContain(wallet.privateKey.slice(2));
  });

  it("signs a withdraw check over the packed target, amount, contract and withdrawn", () => {
    const wallet = Wallet.createRandom();
    const target = Wallet.createRandom().address;
    const contract = Wallet.createRandom().address;
    const signature = signV2WithdrawCheck(
      wallet,
      target.toLowerCase(),
      contract.toLowerCase(),
      10n ** 18n,
      5n,
    );
    const message = solidityPacked(
      ["address", "uint256", "address", "uint256"],
      [target, 10n ** 18n, contract, 5n],
    );
    expect(verifyMessage(getBytes(message), signature)).toBe(wallet.address);
  });
});

describe("solidity types for signed checks", () => {
  const address = Wallet.createRandom().address;

  it.each([
    [address, "address"],
    ["123", "uint256"],
    ["company", "string"],
    [5, "uint256"],
    [5n, "uint256"],
    [true, "bool"],
    [[address], "address[]"],
    [["1", "2"], "uint256[]"],
  ])("types %s as %s", (value, type) => {
    expect(getSolidityType(value)).toBe(type);
  });

  it("rejects empty arrays and unsupported values", () => {
    expect(() => getSolidityType([])).toThrow();
    expect(() => getSolidityType({})).toThrow();
    expect(() => getSolidityType(null)).toThrow();
  });
});

describe("legacy backup wallets", () => {
  it("reads the wallet from the profile after version 1.0.8", () => {
    expect(
      getLegacyWallet({
        configs: { version: "1.0.9", salt: "synthetic-salt" },
        profile: { encryptedWallet: "synthetic-wallet" },
      } as never),
    ).toEqual({ data: "synthetic-wallet", password: "synthetic-salt" });
  });

  it.each(["1.0.8", "1.0.7"])(
    "reads the wallet from the configs in version %s",
    (version) => {
      expect(
        getLegacyWallet({
          configs: {
            version,
            salt: "synthetic-salt",
            encryptedWallet: "synthetic-wallet",
          },
        } as never),
      ).toEqual({ data: "synthetic-wallet", password: "synthetic-salt" });
    },
  );

  it("rejects a backup without a salt or wallet", () => {
    expect(() =>
      getLegacyWallet({
        configs: { version: "1.0.9" },
        profile: { encryptedWallet: "synthetic-wallet" },
      } as never),
    ).toThrow(BaseError);
    expect(() =>
      getLegacyWallet({
        configs: { version: "1.0.9", salt: "synthetic-salt" },
      } as never),
    ).toThrow(BaseError);
  });

  it.each([
    ["without a version", { configs: { salt: "synthetic-salt" } }],
    ["without configs", {}],
    ["that is null", null],
  ])("rejects a backup %s as an invalid backup file", (_name, backup) => {
    expect(() => getLegacyWallet(backup as never)).toThrow(
      "backup file is not valid",
    );
  });
});
