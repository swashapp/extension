import clsx from "clsx";
import { useEffect, useRef, useState } from "react";

import { VerificationActionType, VerificationType } from "@/enums/api.enum";
import { ButtonColors } from "@/enums/button.enum";
import { SystemMessage } from "@/enums/message.enum";
import { helper } from "@/helper";
import { GetIpLocationRes } from "@/types/api/ip.type";
import { MultiPageRef } from "@/types/ui.type";
import { Button } from "@/ui/components/button/button";
import { DialogBody, DialogFooter } from "@/ui/components/dialog/dialog";
import { PhoneInput } from "@/ui/components/input/phone-input";
import { MultiPageView } from "@/ui/components/multi-page-view/multi-page-view";
import { closePopup, showPopup } from "@/ui/components/popup/popup";
import { Recaptcha } from "@/ui/components/recaptcha/recaptcha";
import { toastMessage } from "@/ui/components/toast/toast-message";
import { VerifyCode } from "@/ui/components/verify-code/verify-code";
import { WaitForDone } from "@/ui/components/wait-for-done/wait-for-done";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";
import { isValidPhoneNumber } from "@/utils/validator.util";
import InfoIcon from "~/images/icons/hexagon-info.svg?react";

import styles from "./phone-verification.module.css";

export const PHONE_DIALOG_TITLE = "phone-verification-title";

export function VerifyMobile({ phone }: { phone: string }) {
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

export function PhoneDialog({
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
    <DialogBody>
      <h2 id={PHONE_DIALOG_TITLE} className={"card-title"}>
        Phone verification
      </h2>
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
          className={clsx(
            "bg-danger flex gap8 align-center round",
            styles.error,
          )}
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
    </DialogBody>
  );
}
