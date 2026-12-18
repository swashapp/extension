import clsx from "clsx";
import { ReactNode, useCallback, useId, useRef, useState } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { helper } from "@/helper";
import { GetCharityInfoRes } from "@/types/api/charity.type";
import { OngoingDonationRes } from "@/types/api/donation.type";
import { MultiPageRef } from "@/types/ui.type";
import { Button } from "@/ui/components/button/button";
import { DialogBody, DialogFooter } from "@/ui/components/dialog/dialog";
import { NumericInput } from "@/ui/components/input/numeric-input";
import { MultiPageView } from "@/ui/components/multi-page-view/multi-page-view";
import { SplitBar } from "@/ui/components/split-bar/split-bar";
import { useAccountBalance } from "@/ui/hooks/use-account-balance";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";
import { formatFigure } from "@/utils/string.util";

import styles from "./donate.module.css";

export const DONATE_DIALOG_TITLE = "dlg-donate-title";

// A group of radio buttons drawn as cards or pills.
function Choice<T extends string | number>({
  legend,
  name,
  options,
  value,
  onChange,
  className,
}: {
  legend: string;
  name: string;
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}): ReactNode {
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={className}>
        {options.map((option) => (
          <label
            key={option.value}
            className={clsx(styles.option, {
              [styles.selected]: option.value === value,
            })}
          >
            <input
              type={"radio"}
              name={name}
              className={"sr-only"}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Donate({
  charity,
  onDonate,
}: {
  charity: GetCharityInfoRes;
  onDonate?: (ongoing: OngoingDonationRes) => void;
}): ReactNode {
  const ref = useRef<MultiPageRef>();
  const name = useId();

  const { safeRun } = useErrorHandler();
  const { balance } = useAccountBalance();

  const [loading, setLoading] = useState<boolean>(false);
  const [isOngoing, setIsOngoing] = useState<boolean>(false);
  const [amount, setAmount] = useState<number>(0);
  const [percent, setPercent] = useState<number>(25);

  const donate = useCallback(() => {
    safeRun(
      async () => {
        setLoading(true);
        if (isOngoing) {
          const ongoing = await helper("user").addOngoingDonation(
            charity.id,
            percent,
          );
          if (onDonate) onDonate(ongoing);
        } else {
          await helper("payment").donate(charity.wallet, amount);
        }
        ref.current?.next();
      },
      {
        finally: () => {
          setLoading(false);
        },
      },
    );
  }, [safeRun, isOngoing, charity, percent, onDonate, amount]);

  return (
    <MultiPageView ref={ref}>
      <DialogBody key={"form"}>
        <div className={"flex align-center gap16"}>
          <img className={styles.headLogo} src={charity.logo} alt={""} />
          <h2 id={DONATE_DIALOG_TITLE} className={"card-title"}>
            Donate to {charity.name}
          </h2>
        </div>
        <Choice
          legend={"Donation type"}
          name={`${name}-type`}
          className={styles.cards}
          value={isOngoing ? "ongoing" : "once"}
          onChange={(value) => setIsOngoing(value === "ongoing")}
          options={[
            {
              value: "once",
              label: (
                <>
                  <span className={styles.cardTitle}>One-off</span>
                  <span className={styles.cardText}>
                    Give an amount once, from your balance.
                  </span>
                </>
              ),
            },
            {
              value: "ongoing",
              label: (
                <>
                  <span className={styles.cardTitle}>Ongoing</span>
                  <span className={styles.cardText}>
                    Give a share of what you earn each day.
                  </span>
                </>
              ),
            },
          ]}
        />
        {/* The balance matters for a one-off gift, not a daily share. */}
        {isOngoing ? null : (
          <p>
            <span className={"muted"}>Available balance: </span>
            <span className={"bold"}>{formatFigure(balance)} SWASH</span>
          </p>
        )}
        {isOngoing ? (
          <div className={"flex col gap12"}>
            <p id={`${name}-share`} className={styles.legend}>
              Share of your daily earnings
            </p>
            <SplitBar
              value={100 - percent}
              onChange={(keep) => setPercent(100 - keep)}
              step={25}
              highest={75}
              labelledBy={`${name}-share`}
              valueText={(keep) =>
                `${charity.name} gets ${100 - keep}%, you keep ${keep}%`
              }
              left={`You · ${100 - percent}%`}
              right={
                <>
                  Charity · {percent}%
                  <img className={styles.barLogo} src={charity.logo} alt={""} />
                </>
              }
            />
          </div>
        ) : (
          <NumericInput
            label={"Donation amount"}
            name={"amount"}
            value={amount}
            unit={"SWASH"}
            stepper
            onMax={() => setAmount(balance)}
            maxDisabled={!(balance > 0)}
            // The balance is NaN until it loads; no maximum until then.
            inputProps={
              Number.isFinite(balance)
                ? { step: 0.25, min: 1, max: balance }
                : { step: 0.25, min: 1 }
            }
            autoFocus={true}
            setValue={(value) => {
              if (value >= 0 && value <= balance) setAmount(value);
              else if (value < 0) setAmount(0);
              else setAmount(balance);
            }}
            error={amount < 0 || amount > balance}
          />
        )}
        {isOngoing ? (
          <p className={styles.example} aria-live={"polite"}>
            If you earn <b>10 SWASH</b> today,{" "}
            {percent === 100 ? (
              <>
                all <b>10 SWASH</b> go to {charity.name}.
              </>
            ) : (
              <>
                <b>{percent / 10} SWASH</b> goes to {charity.name} and you keep{" "}
                <b>{10 - percent / 10}</b>.
              </>
            )}{" "}
            You can stop it at any time on the Donations page.
          </p>
        ) : null}
        <DialogFooter>
          <Button
            text={"Next"}
            disabled={
              (!isOngoing && +amount === 0) ||
              (isOngoing && percent === 0) ||
              isNaN(balance)
            }
            onClick={() => ref.current?.next()}
          />
        </DialogFooter>
      </DialogBody>
      <DialogBody key={"confirm"}>
        <h2 className={"card-title"}>Confirm your donation</h2>
        <dl className={"detail-list"}>
          <div>
            <dt>Charity</dt>
            <dd>{charity.name}</dd>
          </div>
          <div>
            <dt>Donation type</dt>
            <dd>{isOngoing ? "Ongoing" : "One-off"}</dd>
          </div>
          {isOngoing ? null : (
            <div>
              <dt>Available balance</dt>
              <dd>{formatFigure(balance)} SWASH</dd>
            </div>
          )}
          <div>
            <dt>{isOngoing ? "Share of daily earnings" : "Donation amount"}</dt>
            <dd>
              {isOngoing
                ? `${percent}% per day`
                : `${formatFigure(amount)} SWASH`}
            </dd>
          </div>
        </dl>
        <DialogFooter>
          <Button
            text={"Back"}
            color={ButtonColors.SECONDARY}
            onClick={() => ref.current?.back()}
          />
          <Button text={"Confirm"} loading={loading} onClick={donate} />
        </DialogFooter>
      </DialogBody>
      <DialogBody key={"thanks"}>
        <div className={"flex col align-center gap16 text-center"}>
          <img className={styles.logo} src={charity.logo} alt={charity.name} />
          <h2 className={"card-title"}>Thank you</h2>
          <p>
            Thank you for your donation to {charity.name}. You can manage your
            donations at any time on the Donations page.
          </p>
        </div>
        <DialogFooter />
      </DialogBody>
    </MultiPageView>
  );
}
