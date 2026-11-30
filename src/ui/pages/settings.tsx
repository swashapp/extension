import clsx from "clsx";
import {
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import CopyToClipboard from "react-copy-to-clipboard";
import QRCode from "react-qr-code";

import { VerificationActionType, VerificationType } from "@/enums/api.enum";
import { ButtonColors } from "@/enums/button.enum";
import { CloudServices } from "@/enums/cloud.enum";
import { SystemMessage } from "@/enums/message.enum";
import { helper } from "@/helper";
import { GetMergeHistoryRes } from "@/types/api/account.type";
import { GetIpLocationRes } from "@/types/api/ip.type";
import { MultiPageRef } from "@/types/ui.type";
import { WalletOptions } from "@/types/wallet.type";
import { BackupOption } from "@/ui/components/backup-restore/backup-option";
import { RestoreMenu } from "@/ui/components/backup-restore/restore-menu";
import { Button } from "@/ui/components/button/button";
import { Checkbox } from "@/ui/components/checkbox/checkbox";
import { DynamicTable } from "@/ui/components/dynamic-table/dynamic-table";
import { Input } from "@/ui/components/input/input";
import { PhoneInput } from "@/ui/components/input/phone-input";
import { MultiPageView } from "@/ui/components/multi-page-view/multi-page-view";
import { PageHeader } from "@/ui/components/page-header/page-header";
import { closePopup, showPopup } from "@/ui/components/popup/popup";
import { WaitingProgressBar } from "@/ui/components/progress/waiting-progress";
import { Recaptcha } from "@/ui/components/recaptcha/recaptcha";
import { toastMessage } from "@/ui/components/toast/toast-message";
import { VerifyCode } from "@/ui/components/verify-code/verify-code";
import { WaitForDone } from "@/ui/components/wait-for-done/wait-for-done";
import { DashboardContext } from "@/ui/context/dashboard.context";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";
import { getLegacyWallet } from "@/utils/backup.util";
import { getAppVersion } from "@/utils/browser.util";
import { isValidPassword, isValidPhoneNumber } from "@/utils/validator.util";
import CopyIcon from "~/images/icons/copy.svg?react";
import DragNDropIcon from "~/images/icons/drag-n-drop.svg?react";
import FileIcon from "~/images/icons/file.svg?react";
import InfoIcon from "~/images/icons/hexagon-info.svg?react";
import DropboxIcon from "~/images/icons/logos/dropbox.svg?react";
import GoogleDriveIcon from "~/images/icons/logos/google-drive.svg?react";

import styles from "./settings.module.css";

function SetPassword({ email, password }: { email: string; password: string }) {
  const ref = useRef<MultiPageRef>();
  const { safeRun } = useErrorHandler();

  const [challenge, setChallenge] = useState<string>("");
  const [requestId, setRequestId] = useState<string>("");
  const [code, setCode] = useState<string>("");

  return (
    <MultiPageView ref={ref}>
      <Recaptcha
        onBack={() => {
          closePopup();
        }}
        onDataReceived={({ token }: { token: string }) => {
          setChallenge(token);
          ref.current?.next();
        }}
      />
      <WaitForDone
        onBack={() => {
          setChallenge("");
          setRequestId("");
          ref.current?.back();
        }}
        onLoad={() => {
          safeRun(async () => {
            const verify = await helper("user").verify(
              VerificationActionType.RESET_PASSWORD,
              challenge,
            );
            setRequestId(verify.request_id);
            ref.current?.next();
          });
        }}
      />
      <VerifyCode
        text={email}
        nextButtonText={"Set password"}
        onBack={() => {
          setChallenge("");
          setRequestId("");
          setCode("");
          ref.current?.back(2);
        }}
        onNext={async (code) => {
          setCode(code);
          ref.current?.next();
        }}
        onResetCountdown={async () => {
          safeRun(async () => {
            const { request_id } = await helper("user").resetVerify(
              VerificationType.EMAIL,
              requestId,
            );
            setRequestId(request_id);
          });
        }}
      />
      <WaitForDone
        onBack={() => {
          setChallenge("");
          setRequestId("");
          setCode("");
          ref.current?.back(3);
        }}
        onLoad={async () => {
          safeRun(
            async () => {
              await helper("user").resetPassword(
                email,
                password,
                requestId,
                code,
              );
              toastMessage("success", SystemMessage.SUCCESSFULLY_SET_PASSWORD);
              closePopup();
            },
            {
              failure: async () => {
                toastMessage("error", SystemMessage.FAILED_SET_PASSWORD);
              },
            },
          );
        }}
      />
    </MultiPageView>
  );
}

function VerifyMobile({ phone }: { phone: string }) {
  const ref = useRef<MultiPageRef>();
  const { safeRun } = useErrorHandler();

  const [challenge, setChallenge] = useState<string>("");
  const [requestId, setRequestId] = useState<string>("");
  const [code, setCode] = useState<string>("");

  return (
    <MultiPageView ref={ref}>
      <Recaptcha
        onBack={() => {
          setChallenge("");
          closePopup();
        }}
        onDataReceived={({ token }: { token: string }) => {
          setChallenge(token);
          ref.current?.next();
        }}
      />
      <WaitForDone
        onBack={() => {
          setChallenge("");
          setRequestId("");
          ref.current?.back();
        }}
        onLoad={() => {
          safeRun(async () => {
            const verify = await helper("user").verify(
              VerificationActionType.INFO,
              challenge,
              VerificationType.PHONE,
              phone,
            );
            setRequestId(verify.request_id);
            ref.current?.next();
          });
        }}
      />
      <VerifyCode
        text={phone}
        nextButtonText={"Verify"}
        onBack={() => {
          setChallenge("");
          setRequestId("");
          setCode("");
          ref.current?.back(2);
        }}
        onNext={async (code) => {
          setCode(code);
          ref.current?.next();
        }}
        onResetCountdown={async () => {
          safeRun(async () => {
            const { request_id } = await helper("user").resetVerify(
              VerificationType.PHONE,
              requestId,
            );
            setRequestId(request_id);
          });
        }}
      />
      <WaitForDone
        onBack={() => {
          setChallenge("");
          setRequestId("");
          setCode("");
          ref.current?.back(3);
        }}
        onLoad={async () => {
          safeRun(
            async () => {
              await helper("user").updateVerifiedInfo(requestId, code);
              toastMessage(
                "success",
                SystemMessage.SUCCESSFULLY_UPDATED_PHONE_NUMBER,
              );
              closePopup();
            },
            {
              failure: async () => {
                toastMessage(
                  "error",
                  SystemMessage.FAILED_UPDATED_PHONE_NUMBER,
                );
              },
            },
          );
        }}
      />
    </MultiPageView>
  );
}

function MergeAccount() {
  const ref = useRef<MultiPageRef>();
  const { safeRun } = useErrorHandler();

  const [check1, setCheck1] = useState<boolean>(false);
  const [check2, setCheck2] = useState<boolean>(false);
  const [check3, setCheck3] = useState<boolean>(false);

  const [Loading, setLoading] = useState<boolean>(false);
  const [hLoading, setHLoading] = useState<boolean>(false);
  const [history, setHistory] = useState<GetMergeHistoryRes[]>([]);

  const getMergeHistory = useCallback(() => {
    safeRun(
      async () => {
        setHLoading(true);
        const history = await helper("user").getMergeHistory();
        setHistory(history);
      },
      {
        finally: () => {
          setHLoading(false);
        },
      },
    );
  }, [safeRun]);

  useEffect(() => {
    getMergeHistory();
  }, [getMergeHistory]);

  const merge = useCallback(
    async (options: WalletOptions) => {
      safeRun(
        async () => {
          setLoading(true);
          const status = await helper("user").getMigrationStatus(options);
          if (status.mergeable) {
            await helper("user").merge(
              status.balance,
              status.withdrawn,
              options,
            );
            toastMessage("success", SystemMessage.SUCCESSFULLY_MERGED_ACCOUNT);
            getMergeHistory();

            setCheck1(false);
            setCheck2(false);
            setCheck3(false);
            ref.current?.back();
          }
        },
        {
          finally: () => {
            setLoading(false);
          },
        },
      );
    },
    [getMergeHistory, safeRun],
  );

  const onPrivateKey = useCallback(
    async (privateKey: string) => {
      await merge({ privateKey });
    },
    [merge],
  );

  const onBackupFile = useCallback(
    async (backup: string) => {
      await merge({ encrypted: getLegacyWallet(JSON.parse(backup)) });
    },
    [merge],
  );

  return (
    <div className={clsx("flex gap16", styles.merge)}>
      <div className={clsx("no-overflow", styles.box, styles.flow)}>
        <MultiPageView ref={ref}>
          <div className={"flex col gap24"}>
            <p className={"bold"}>Merge Accounts</p>
            <div className={"flex col align-start gap12"}>
              <div className={"flex align-center gap8"}>
                <Checkbox
                  checked={check1}
                  onChange={() => {
                    setCheck1(!check1);
                  }}
                  label={
                    <p className={"small"}>
                      I confirm that I am aware that merging my accounts will
                      transfer my data and earnings.
                    </p>
                  }
                />
              </div>
              <div className={"flex align-center gap8"}>
                <Checkbox
                  checked={check2}
                  onChange={() => {
                    setCheck2(!check2);
                  }}
                  label={
                    <p className={"small"}>
                      I confirm that merging my accounts is irreversible.
                    </p>
                  }
                />
              </div>
              <div className={"flex align-center gap8"}>
                <Checkbox
                  checked={check3}
                  onChange={() => {
                    setCheck3(!check3);
                  }}
                  label={
                    <p className={"small"}>
                      I confirm that I understand that I can no longer create
                      multiple accounts with one email.
                    </p>
                  }
                />
              </div>
            </div>
            <div>
              <Button
                text={`Start`}
                disabled={!check1 || !check2 || !check3}
                color={ButtonColors.PRIMARY}
                onClick={() => {
                  ref.current?.next();
                }}
              />
            </div>
          </div>
          <div className={clsx("flex col justify-between", styles.flow)}>
            {Loading ? (
              <WaitingProgressBar />
            ) : (
              <>
                <RestoreMenu
                  onPrivateKey={onPrivateKey}
                  onBackupFile={onBackupFile}
                />
                <div>
                  <Button
                    text={`Back`}
                    color={ButtonColors.PRIMARY}
                    onClick={() => {
                      ref.current?.back();
                    }}
                  />
                </div>
              </>
            )}
          </div>
        </MultiPageView>
      </div>
      <div className={clsx("bg-lightest-grey no-overflow", styles.box)}>
        <DynamicTable
          data={history}
          loading={hLoading}
          total={history.length}
          hidePagination={true}
          onEmptyDataDisplay={
            <p className={"small bold"}>Your merge history is empty</p>
          }
        />
      </div>
    </div>
  );
}

function DialogFooter({ children }: { children?: ReactNode }) {
  return (
    <div className={clsx("flex wrap gap12", styles.footer)}>
      {children}
      <Button
        text={"Close"}
        color={ButtonColors.SECONDARY}
        onClick={() => closePopup()}
      />
    </div>
  );
}

function BackupDialog() {
  const { safeRun } = useErrorHandler();

  const [privateKey, setPrivateKey] = useState<string>("");
  const [loading, setLoading] = useState<string>("");

  // The private key is loaded only while this dialog is open.
  useEffect(() => {
    safeRun(async () => {
      setPrivateKey(await helper("wallet").get());
    });
  }, [safeRun]);

  const upload = useCallback(
    (service: CloudServices, name: string) => {
      safeRun(
        async () => {
          setLoading(name);
          await helper("backup").uploadToCloud(service);
          toastMessage(
            "success",
            SystemMessage.SUCCESSFULLY_UPLOAD_BACKUP_FILE,
          );
        },
        {
          failure: () => {
            toastMessage("error", SystemMessage.FAILED_UPLOAD_BACKUP_FILE);
          },
          finally: () => {
            setLoading("");
          },
        },
      );
    },
    [safeRun],
  );

  return (
    <div className={clsx("flex col gap24", styles.dialog)}>
      <h2 className={"card-title"}>Back up your account</h2>
      <p>
        Don’t forget to download your settings to make sure you can access your
        account on other devices or browsers.
      </p>
      <p>
        If you lose access but don’t have this in a safe place, then you won’t
        be able to access your wallet. Think of this like a password. Do not
        share your private key or saved file with anyone and make sure to store
        it securely offline.
      </p>
      <div className={"flex gap12 wrap"}>
        <BackupOption
          text={"Local File"}
          icon={<FileIcon className={styles.icon} />}
          type={2}
          onClick={() => {
            safeRun(async () => {
              await helper("backup").download();
              toastMessage(
                "success",
                SystemMessage.SUCCESSFULLY_CREATE_BACKUP_FILE,
              );
            });
          }}
        />
        <BackupOption
          text={"Dropbox"}
          icon={<DropboxIcon className={styles.icon} />}
          type={2}
          loading={loading === "Dropbox"}
          onClick={() => upload(CloudServices.DROPBOX, "Dropbox")}
        />
        <BackupOption
          text={"Google Drive"}
          icon={<GoogleDriveIcon className={styles.icon} width={27} />}
          type={2}
          loading={loading === "Google Drive"}
          onClick={() => upload(CloudServices.GOOGLE_DRIVE, "Google Drive")}
        />
        <CopyToClipboard text={privateKey}>
          <BackupOption
            text={"Copy private key"}
            icon={<DragNDropIcon className={styles.icon} />}
            type={2}
            onClick={
              privateKey
                ? () => {
                    toastMessage(
                      "success",
                      SystemMessage.SUCCESSFULLY_COPIED_PRIVATE_KEY,
                    );
                  }
                : undefined
            }
          />
        </CopyToClipboard>
      </div>
      <DialogFooter />
    </div>
  );
}

function QrDialog() {
  const { safeRun } = useErrorHandler();
  const [privateKey, setPrivateKey] = useState<string>("");

  // The private key is loaded only while this dialog is open.
  useEffect(() => {
    safeRun(async () => {
      setPrivateKey(await helper("wallet").get());
    });
  }, [safeRun]);

  return (
    <div className={clsx("flex col gap24", styles.dialog)}>
      <h2 className={"card-title"}>Mobile app login</h2>
      <p>
        Logging in with the Swash mobile app? Scan the QR code below to sync
        your devices.
      </p>
      <p>
        This QR code is your private key. Anyone who scans it can open your
        account. Do not share it or take a screenshot.
      </p>
      {privateKey ? (
        <QRCode value={privateKey} className={styles.qr} />
      ) : (
        <WaitingProgressBar />
      )}
      <DialogFooter />
    </div>
  );
}

function PasswordDialog({ email }: { email: string }) {
  const [masterPass, setMasterPass] = useState<string>("");
  const [confirmMasterPass, setConfirmMasterPass] = useState<string>("");

  const isPasswordValid = useMemo(
    () => masterPass === confirmMasterPass && isValidPassword(masterPass),
    [masterPass, confirmMasterPass],
  );

  const onSetPassword = useCallback(() => {
    if (isPasswordValid) {
      showPopup({
        closable: false,
        closeOnBackDropClick: true,
        size: "custom",
        content: <SetPassword email={email} password={masterPass} />,
      });
    }
  }, [email, isPasswordValid, masterPass]);

  return (
    <div className={clsx("flex col gap24", styles.dialog)}>
      <h2 className={"card-title"}>Change master password</h2>
      <Input
        type={"password"}
        label={"Master password"}
        placeholder={"Enter your master password"}
        value={masterPass}
        onChange={(e) => {
          setMasterPass(e.target.value);
        }}
      />
      <Input
        type={"password"}
        label={"Confirm master password"}
        placeholder={"Enter your master password again"}
        value={confirmMasterPass}
        onChange={(e) => {
          setConfirmMasterPass(e.target.value);
        }}
        onKeyUp={(e) => {
          if (e.key === "Enter") onSetPassword();
        }}
      />
      <DialogFooter>
        <Button
          text={"Update"}
          color={ButtonColors.PRIMARY}
          disabled={!isPasswordValid}
          onClick={onSetPassword}
        />
      </DialogFooter>
    </div>
  );
}

function PhoneDialog({
  current,
  canVerify,
  verifyThreshold,
}: {
  current: string;
  canVerify: boolean;
  verifyThreshold: string;
}) {
  const { safeRun } = useErrorHandler();

  const [country, setCountry] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [phoneIsValid, setPhoneIsValid] = useState<boolean>(false);

  useEffect(() => {
    safeRun(async () => {
      const location = (await helper("cache").getData(
        "location",
      )) as GetIpLocationRes;
      setCountry(location.country_code);
    });
  }, [safeRun]);

  return (
    <div className={clsx("flex col gap24", styles.dialog)}>
      <h2 className={"card-title"}>Phone verification</h2>
      {canVerify ? (
        <PhoneInput
          label={"Phone number"}
          value={phone}
          country={country.toLocaleLowerCase()}
          placeholder={current}
          onChange={(phone) => {
            setPhone(`+${phone}`);
            setPhoneIsValid(isValidPhoneNumber(phone));
          }}
        />
      ) : (
        <div
          className={clsx("bg-pink flex gap8 align-center round", styles.error)}
        >
          <InfoIcon />
          <p className={"small"}>
            You will be able to verify and withdraw when you have a minimum
            balance of {verifyThreshold} $SWASH.
          </p>
        </div>
      )}
      <DialogFooter>
        {canVerify ? (
          <Button
            text={"Verify phone"}
            color={ButtonColors.PRIMARY}
            disabled={!phoneIsValid}
            onClick={() => {
              showPopup({
                closable: false,
                closeOnBackDropClick: true,
                size: "custom",
                content: <VerifyMobile phone={phone} />,
              });
            }}
          />
        ) : null}
      </DialogFooter>
    </div>
  );
}

function MergeDialog() {
  return (
    <div className={clsx("flex col gap24", styles.dialog, styles.wide)}>
      <h2 className={"card-title"}>Merge older accounts</h2>
      <p>
        If you were a Swash user before 13 February 2025 and had multiple
        accounts, you can use this feature to merge your old accounts with this
        one. Doing so enables you to transfer your previous data and balances to
        this version.
      </p>
      <div
        className={clsx(
          "bg-soft-yellow flex gap8 align-center round",
          styles.warning,
        )}
      >
        <InfoIcon />
        <p className={"small"}>
          Please note that in the new version, it is no longer possible to
          create multiple accounts using a single email.
        </p>
      </div>
      <p>
        Use the options below to merge your accounts. If you merge an old
        account, all important data will be transferred and your old account
        will no longer be accessible through the previous version.
      </p>
      <MergeAccount />
      <DialogFooter />
    </div>
  );
}

function openDialog(content: ReactNode) {
  showPopup({
    closable: false,
    closeOnBackDropClick: true,
    size: "custom",
    content,
  });
}

function AccountRow({
  title,
  text,
  action,
  onClick,
}: {
  title: string;
  text: string;
  action: string;
  onClick: () => void;
}) {
  return (
    <li className={clsx("flex align-center gap16", styles.row)}>
      <div className={clsx("flex col gap4", styles.rowText)}>
        <h3 className={styles.rowTitle}>{title}</h3>
        <p className={styles.muted}>{text}</p>
      </div>
      <Button text={action} color={ButtonColors.SECONDARY} onClick={onClick} />
    </li>
  );
}

export function Settings(): ReactNode {
  const { safeRun } = useErrorHandler();
  const { account } = useContext(DashboardContext);

  const [canVerify, setCanVerify] = useState<boolean>(false);
  const [verifyThreshold, setVerifyThreshold] = useState<string>("");
  const [deviceId, setDeviceId] = useState<string>("");

  useEffect(() => {
    safeRun(async () => {
      const { result, minAmount } =
        await helper("payment").getVerifyThreshold();
      setCanVerify(result);
      setVerifyThreshold(minAmount);
    });
  }, [safeRun]);

  useEffect(() => {
    safeRun(async () => {
      setDeviceId((await helper("cache").get("device_key")) as string);
    });
  }, [safeRun]);

  const openPhone = () =>
    openDialog(
      <PhoneDialog
        current={account.phone}
        canVerify={canVerify}
        verifyThreshold={verifyThreshold}
      />,
    );

  return (
    <>
      <PageHeader />
      <div className={"flex col gap24"}>
        <section
          className={"surface-card flex col gap16"}
          aria-labelledby={"account-phone"}
        >
          <div className={"flex align-center gap12 wrap"}>
            <h2 id={"account-phone"} className={"card-title"}>
              Phone verification
            </h2>
            <span
              className={clsx(styles.chip, {
                [styles.done]: account.is_verified,
              })}
            >
              {account.is_verified ? "Verified" : "Not verified"}
            </span>
          </div>
          <p className={styles.muted}>
            {account.is_verified
              ? "You can withdraw to crypto."
              : "You need a verified phone to withdraw to crypto."}
          </p>
          <div className={"flex align-center gap16 wrap"}>
            {account.phone ? <p>{account.phone}</p> : null}
            <Button
              text={account.is_verified ? "Change number" : "Verify phone"}
              color={
                account.is_verified
                  ? ButtonColors.SECONDARY
                  : ButtonColors.PRIMARY
              }
              onClick={openPhone}
            />
          </div>
        </section>

        <section
          className={"surface-card flex col gap8"}
          aria-labelledby={"account-access"}
        >
          <h2 id={"account-access"} className={"card-title"}>
            Sign-in and backup
          </h2>
          <ul className={styles.rows}>
            <AccountRow
              title={"Backup"}
              text={
                "Save your private key so you can get back into your account on another browser."
              }
              action={"Back up"}
              onClick={() => openDialog(<BackupDialog />)}
            />
            <AccountRow
              title={"Mobile app login"}
              text={"Scan a QR code with the Swash mobile app to log in there."}
              action={"Show QR code"}
              onClick={() => openDialog(<QrDialog />)}
            />
            <AccountRow
              title={"Master password"}
              text={
                "It lets you into your Swash account on other browsers and devices."
              }
              action={"Change"}
              onClick={() =>
                openDialog(<PasswordDialog email={account.email} />)
              }
            />
            <AccountRow
              title={"Older accounts"}
              text={
                "Had a Swash account before 13 February 2025? Merge it into this one."
              }
              action={"Merge"}
              onClick={() => openDialog(<MergeDialog />)}
            />
          </ul>
        </section>

        <section
          className={"surface-card flex col gap16"}
          aria-labelledby={"account-details"}
        >
          <h2 id={"account-details"} className={"card-title"}>
            Account details
          </h2>
          <dl className={styles.details}>
            <dt>Email</dt>
            <dd>{account.email}</dd>
            <dt>Wallet address</dt>
            <dd className={"flex align-center gap8"}>
              <span className={styles.wallet}>{account.wallet}</span>
              <CopyToClipboard text={account.wallet}>
                <button
                  type={"button"}
                  className={styles.copy}
                  aria-label={"Copy wallet address"}
                  onClick={() =>
                    toastMessage(
                      "success",
                      SystemMessage.SUCCESSFULLY_COPIED_WALLET_ADDRESS,
                    )
                  }
                >
                  <CopyIcon aria-hidden={true} />
                </button>
              </CopyToClipboard>
            </dd>
            <dt>Device ID</dt>
            <dd>{deviceId}</dd>
            <dt>Swash version</dt>
            <dd>{getAppVersion()}</dd>
          </dl>
          <p className={clsx("small", styles.muted)}>
            These cannot be changed.
          </p>
        </section>
      </div>
    </>
  );
}
