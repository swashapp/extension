import clsx from "clsx";
import {
  Dispatch,
  ReactNode,
  SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { ButtonColors } from "@/enums/button.enum";
import { SystemMessage } from "@/enums/message.enum";
import { helper } from "@/helper";
import { DASHBOARD_PATHS, SUPPORT_URLS } from "@/paths";
import { GetIpLocationRes } from "@/types/api/ip.type";
import {
  GetGiftCardProductRes,
  OngoingWithdrawRes,
  VoucherRes,
  WithdrawInfoRes,
  WithdrawNetworkInfoRes,
  WithdrawNetworkTokensRes,
} from "@/types/api/withdraw.type";
import { MultiPageRef, SelectItem } from "@/types/ui.type";
import { Illustration } from "@/ui/components/art/illustration-symbol";
import { Button } from "@/ui/components/button/button";
import { CopyButton } from "@/ui/components/copy-button/copy-button";
import {
  DialogBody,
  DialogFooter,
  openDialog,
} from "@/ui/components/dialog/dialog";
import { SearchEndAdornment } from "@/ui/components/input/end-adornments/search-end-adornment";
import { Input } from "@/ui/components/input/input";
import { NumericInput } from "@/ui/components/input/numeric-input";
import { Select } from "@/ui/components/input/select";
import { Link } from "@/ui/components/link/link";
import { MultiPageView } from "@/ui/components/multi-page-view/multi-page-view";
import { MultiTabView } from "@/ui/components/multi-tab-view/multi-tab-view";
import { WalletOffers } from "@/ui/components/offers/offers";
import { PageAd } from "@/ui/components/page-ad/page-ad";
import { openPhoneDialog } from "@/ui/components/phone-verification/open-phone-dialog";
import { closePopup } from "@/ui/components/popup/popup";
import { Spinner } from "@/ui/components/progress/spinner";
import { StepperProgress } from "@/ui/components/progress/stepper-progress";
import { Skeleton } from "@/ui/components/skeleton/skeleton";
import { toastMessage } from "@/ui/components/toast/toast-message";
import {
  VERIFIED_USERS_ONLY_TITLE,
  VerifiedUsersOnly,
} from "@/ui/components/verification/verified-users-only";
import { DashboardContext } from "@/ui/context/dashboard.context";
import { useAccountBalance } from "@/ui/hooks/use-account-balance";
import { useCountUp } from "@/ui/hooks/use-count-up";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";
import { useTabParam } from "@/ui/hooks/use-tab-param";
import { formatDate, isTimeAfter } from "@/utils/date.util";
import { formatFigure, purgeNumber, purgeString } from "@/utils/string.util";
import { isValidWallet } from "@/utils/validator.util";
import NextIcon from "~/images/icons/arrow-1.svg?react";
import BackIcon from "~/images/icons/arrow-2.svg?react";
import CheckIcon from "~/images/icons/check.svg?react";
import CryptoIcon from "~/images/icons/crypto.svg?react";
import MoneyIcon from "~/images/icons/money.svg?react";
import VoucherBodyIcon from "~/images/icons/voucher-body.svg?react";
import VoucherIcon from "~/images/icons/voucher.svg?react";

import styles from "./earnings.module.css";

// The balance counts up to its value when it arrives.
function CountUp({ value }: { value: number }): ReactNode {
  return <>{useCountUp(value)}</>;
}

function AvailableToVerifiedUser(onVerify: () => void) {
  openDialog(
    <VerifiedUsersOnly
      header={"Get verified to withdraw"}
      onVerify={onVerify}
      body={
        <>
          <p>Withdrawal is only available for verified Swash members.</p>
          <p>
            To use the withdrawal options, your phone number has to be verified.
            Take a few minutes to verify your phone number and get ready to
            withdraw your balances.
          </p>
        </>
      }
    />,
    VERIFIED_USERS_ONLY_TITLE,
  );
}

function ReviewWithdrawal({
  amount,
  fee,
  receiving,
  network,
  currency,
  receiver,
  onConfirm,
}: {
  amount: number;
  fee: number;
  receiving: string;
  network: string;
  currency: string;
  receiver: string;
  onConfirm: () => Promise<void>;
}) {
  const [sending, setSending] = useState<boolean>(false);

  return (
    <DialogBody>
      <h2 id={"dlg-review-title"} className={"card-title"}>
        Review withdrawal
      </h2>
      <dl className={"detail-list"}>
        <div>
          <dt>Amount</dt>
          <dd>{formatFigure(amount)} SWASH</dd>
        </div>
        <div>
          <dt>Fee</dt>
          <dd>{formatFigure(fee)} SWASH</dd>
        </div>
        <div>
          <dt>You receive about</dt>
          <dd>{receiving}</dd>
        </div>
        <div>
          <dt>Network</dt>
          <dd>{network}</dd>
        </div>
        <div>
          <dt>Currency</dt>
          <dd>{currency}</dd>
        </div>
        <div>
          <dt>Wallet address</dt>
          <dd>{receiver}</dd>
        </div>
      </dl>
      <DialogFooter>
        <Button
          text={"Withdraw"}
          color={ButtonColors.PRIMARY}
          loading={sending}
          onClick={async () => {
            setSending(true);
            await onConfirm();
            setSending(false);
          }}
        />
      </DialogFooter>
    </DialogBody>
  );
}

function WithdrawCrypto({
  balance,
  networks,
  updatePolling,
}: {
  balance: number;
  networks: WithdrawNetworkInfoRes[];
  updatePolling: Dispatch<SetStateAction<boolean>>;
}) {
  const { safeRun } = useErrorHandler();
  const { account } = useContext(DashboardContext);

  const [loading, setLoading] = useState<boolean>(false);
  const [network, setNetwork] = useState<WithdrawNetworkInfoRes>();
  const [token, setToken] = useState<WithdrawNetworkTokensRes>();
  const [receiver, setReceiver] = useState<string>("");
  const [amount, setAmount] = useState<number>(0);
  const [receiving, setReceiving] = useState<number>(0);

  useEffect(() => {
    if (networks.length > 0) {
      setNetwork(networks[0]);
    } else setNetwork(undefined);
  }, [networks]);

  useEffect(() => {
    const token = network?.tokens?.[0];
    setToken(token);
  }, [balance, network]);

  useEffect(() => {
    setReceiving(-1);

    const timer = setTimeout(() => {
      safeRun(async () => {
        if (!network || !token || amount === 0 || token?.min > amount) {
          setReceiving(0);
          return;
        }

        setReceiving(
          await helper("payment").convertSwashAmount(
            network?.id,
            token?.address || "",
            amount - token.fee,
          ),
        );
      });
    }, 500);

    return () => clearTimeout(timer);
  }, [amount, network, safeRun, token]);

  const onChangeNetwork = (network: string) => {
    const item = networks.find((inf) => inf.name === network);
    setNetwork(item);
  };

  const onChangeCurrency = (currency: string) => {
    const item = network?.tokens.find((t) => t.name === currency);
    setToken(item);
  };

  const withdraw = async () => {
    setLoading(true);
    await safeRun(
      async () => {
        if (network && token) {
          await helper("payment").withdrawByCrypto(
            receiver,
            amount,
            +network.id,
            token.address,
          );
          updatePolling(true);
          toastMessage("success", SystemMessage.SUCCESSFULLY_WITHDRAW_TOKEN);
          closePopup();
        }
      },
      {
        finally: () => {
          setLoading(false);
        },
      },
    );
  };

  // Show amount, fee, network and address before anything is sent (R11).
  const onClickReview = () => {
    if (!account.is_verified) return AvailableToVerifiedUser(openPhone);
    if (!network || !token) return;

    openDialog(
      <ReviewWithdrawal
        amount={amount}
        fee={token.fee}
        receiving={`~ ${formatFigure(purgeNumber(`${receiving}`))} ${token.name}`}
        network={network.name}
        currency={token.name}
        receiver={receiver}
        onConfirm={withdraw}
      />,
      "dlg-review-title",
    );
  };

  const [verifyThreshold, setVerifyThreshold] = useState<{
    canVerify: boolean;
    minAmount: string;
  }>();

  const openPhone = () =>
    openPhoneDialog({
      current: account.phone,
      canVerify: !!verifyThreshold?.canVerify,
      verifyThreshold: verifyThreshold?.minAmount || "",
    });

  useEffect(() => {
    if (account.is_verified || verifyThreshold) return;
    safeRun(async () => {
      const { result, minAmount } =
        await helper("payment").getVerifyThreshold();
      setVerifyThreshold({ canVerify: result, minAmount });
    });
  }, [account.is_verified, safeRun, verifyThreshold]);

  return (
    <div className={clsx("flex col gap24 full-fields", styles.form)}>
      {account.is_verified ? null : (
        <div className={clsx("flex align-center gap16 wrap", styles.notice)}>
          <p className={"bold"}>
            <span className={"attn-mark"} aria-hidden={true} />
            Verify your phone to withdraw to crypto.
          </p>
          <Button
            text={"Verify phone"}
            color={ButtonColors.SECONDARY}
            onClick={openPhone}
          />
        </div>
      )}
      <NumericInput
        name={"Withdraw amount"}
        label={"Amount to withdraw"}
        value={amount}
        unit={"SWASH"}
        stepper
        onMax={() => setAmount(balance)}
        maxDisabled={balance === 0}
        // The balance is NaN until it loads; leave the limits off until then.
        inputProps={
          Number.isFinite(balance)
            ? {
                min: Math.min(balance, token?.min || Number.MAX_SAFE_INTEGER),
                max: balance,
                step: 10,
              }
            : { step: 10 }
        }
        autoFocus={true}
        setValue={(value) => {
          if (value >= 0 && value <= balance) setAmount(value);
          else if (value < 0) setAmount(0);
          else setAmount(balance);
        }}
        // Show the minimum as help until something is typed (R17).
        error={(amount > 0 && amount < (token?.min || 0)) || amount > balance}
        errorMessage={
          amount < (token?.min || 0)
            ? `Minimum withdrawal amount is ${token?.min} SWASH`
            : amount > balance
              ? `Your balance is ${formatFigure(balance)} SWASH`
              : undefined
        }
      />
      {amount === 0 && token ? (
        <p className={clsx("small muted", styles.help)}>
          Minimum {token.min} SWASH
        </p>
      ) : null}
      <Input
        label={"Paste wallet address"}
        value={receiver}
        onChange={(e) => setReceiver(e.target.value as string)}
      />
      <div
        className={clsx("flex justify-between gap16", styles.row, styles.pair)}
      >
        <Select
          label={"Select network"}
          value={network?.name || ""}
          items={networks.map((rec) => {
            return {
              value: rec.name,
              display: rec.name,
              icon: rec.icon,
            };
          })}
          onChange={onChangeNetwork}
        />
        <Select
          label={"Select currency"}
          value={token?.name || ""}
          items={
            network?.tokens.map((rec) => {
              return {
                value: rec.name,
                display: rec.name,
                icon: rec.icon,
              };
            }) || []
          }
          captions={network?.tokens.map((token, index) => (
            <div key={`caption-${index}`} className={"flex justify-between"}>
              <p className={clsx("smaller col-10", styles.caption)}>
                Fee: {token.fee}
              </p>
              <p className={clsx("smaller col-10", styles.caption)}>
                Min withdrawal: {token.min}
              </p>
            </div>
          ))}
          onChange={onChangeCurrency}
        />
      </div>
      <div className={"inset flex col gap8"}>
        <p className={"eyebrow"}>Approximate receiving amount</p>
        {receiving === -1 ? (
          <div>
            <Spinner size={16} />
          </div>
        ) : (
          <p className={styles.receiving}>
            ~ {formatFigure(purgeNumber(`${receiving}`))}{" "}
            <small>{token?.name}</small>
          </p>
        )}
        <p className={"small"}>
          Deducted <span className={"small bold"}>{token?.fee} SWASH</span> as
          fee
        </p>
        <p className={"small"}>
          Need help?{" "}
          <Link
            className={"text-link"}
            url={SUPPORT_URLS.withdrawalHelp}
            external
            newTab
          >
            View guide
          </Link>
        </p>
      </div>
      <Button
        text={"Review withdrawal"}
        className={"full-width-button"}
        color={ButtonColors.PRIMARY}
        disabled={
          !(
            isValidWallet(receiver) &&
            token &&
            amount >= token.min &&
            amount <= balance &&
            // -1 while the receive estimate loads (R11 shows it).
            receiving >= 0
          )
        }
        loading={loading}
        onClick={() => {
          onClickReview();
        }}
      />
    </div>
  );
}

export function WithdrawVouchers({
  vouchers,
  onUse,
}: {
  vouchers: VoucherRes[];
  onUse: (voucher: VoucherRes) => void;
}): ReactNode {
  return (
    <div className={"flex col gap20"}>
      <p className={"bold"}>Select an unused voucher to redeem it:</p>
      <div className={"flex center gap16 wrap"}>
        {vouchers.map(({ amount }, index) => (
          <button
            type={"button"}
            key={`unused-voucher-${index}`}
            className={clsx("flex col relative", styles.voucher)}
            onClick={() => {
              onUse(vouchers[index]);
            }}
          >
            <div className={clsx("flex center", styles.amount)}>
              <p className={"bold"}>$ {amount}</p>
            </div>
            <div className={clsx("flex center", styles.use)}>
              <p className={"small"}>Use voucher</p>
            </div>
            <VoucherBodyIcon
              className={clsx("absolute", styles[`color${amount}`])}
              aria-hidden={true}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

const WITHDRAW_TABS = ["crypto", "gift-card"];

export function Earnings(): ReactNode {
  const ref = useRef<MultiPageRef>();
  const { safeRun } = useErrorHandler();
  const { balance, balanceInUSD, status } = useAccountBalance();
  const [withdrawTab, setWithdrawTab] = useTabParam(WITHDRAW_TABS);
  const { profileLeft } = useContext(DashboardContext);

  const [loading, setLoading] = useState<boolean>(false);
  const [info, setInfo] = useState<WithdrawInfoRes>();
  const [ongoing, setOngoing] = useState<OngoingWithdrawRes>();
  // Whether the latest withdrawal has been asked for once; the ad waits for
  // it, so it does not show and then go.
  const [ongoingChecked, setOngoingChecked] = useState<boolean>(false);
  const [forcePolling, setForcePolling] = useState<boolean>(false);
  const [countries, setCountries] = useState<SelectItem[]>([]);
  const [country, setCountry] = useState<string>("");
  const [values, setValues] = useState<SelectItem[]>([]);
  const [amount, setAmount] = useState<string>("");
  const [cards, setCards] = useState<GetGiftCardProductRes[]>([]);
  const [selected, setSelected] = useState<GetGiftCardProductRes>();
  const [searchText, setSearchText] = useState<string>("");

  const [voucher, setVoucher] = useState<VoucherRes>();
  const [vouchers, setVouchers] = useState<VoucherRes[]>([]);

  const [link, setLink] = useState<string>("");

  useEffect(() => {
    if (info) return;
    safeRun(
      async () => {
        const info = await helper("payment").getWithdrawInfo();
        setInfo(info);
      },
      // The latest withdrawal needs it, so there is nothing to wait for.
      { failure: () => setOngoingChecked(true) },
    );
  }, [info, safeRun]);

  useEffect(() => {
    if (!country) {
      safeRun(async () => {
        const location = (await helper("cache").getData(
          "location",
        )) as GetIpLocationRes;
        setCountry(location.country_code);
      });
    }
  }, [country, safeRun]);

  useEffect(() => {
    if (!info) return;

    let timer: NodeJS.Timeout;

    const isActive = (
      data: OngoingWithdrawRes | undefined,
      info: WithdrawInfoRes | undefined,
    ) => {
      if (data) {
        if (data.isError) return false;
        if (info && data.state === info?.withdrawStates.length - 1)
          return false;
        return !isTimeAfter(data.date + 1800000);
      }
      return false;
    };

    const pollOngoing = async () => {
      await safeRun(
        async () => {
          const ongoingData = await helper("payment").getOngoingPayment();
          setOngoing(ongoingData);

          const interval =
            isActive(ongoingData, info) || forcePolling ? 10000 : 300000;

          if (!isActive(ongoingData, info) && forcePolling)
            setForcePolling(false);

          timer = setTimeout(pollOngoing, interval);
        },
        { finally: () => setOngoingChecked(true) },
      );
    };

    pollOngoing();

    return () => {
      clearTimeout(timer);
    };
  }, [forcePolling, info, safeRun]);

  // Loads on open and again after a redeem, when the member returns here.
  const loadVouchers = useCallback(
    () =>
      safeRun(async () => {
        const response = await helper("payment").getVouchers();
        const vouchers: VoucherRes[] = [];

        Object.keys(response).forEach((key) => {
          response[key].forEach((voucher) => {
            vouchers.push(voucher);
          });
        });

        setVouchers(vouchers);
      }),
    [safeRun],
  );

  useEffect(() => {
    loadVouchers();
  }, [loadVouchers]);

  const onLoadAvailableGiftCards = useCallback(async () => {
    setLink("");
    setLoading(true);
    await safeRun(
      async () => {
        const info = await helper("payment").getGiftCardInfo();
        setCountries(
          info.countries.map((country) => ({
            value: country.code,
            display: country.name,
          })),
        );
        const values = info.priceList.map((price) => ({
          value: price.dollar,
          display: `$${price.dollar} / ${purgeNumber(price.swash)} SWASH`,
        }));
        setValues(values);

        if (values.length > 0) ref.current?.next();
        else if (info.priceList.length === 0)
          toastMessage("error", SystemMessage.NOT_AVAILABLE_GIFT_CARD);
        else toastMessage("error", SystemMessage.NOT_ENOUGH_BALANCE_GIFT_CARD);
      },
      {
        finally: () => {
          setLoading(false);
        },
      },
    );
  }, [safeRun]);

  const onLoadFilteredGiftCard = useCallback(async () => {
    setLoading(true);
    await safeRun(
      async () => {
        setCards(await helper("payment").getGiftCardProducts(country, amount));
        ref.current?.next();
      },
      {
        finally: () => {
          setLoading(false);
        },
      },
    );
  }, [amount, country, safeRun]);

  const onClickPurchaseGiftCard = useCallback(async () => {
    if (!selected) return;

    setLoading(true);
    safeRun(
      async () => {
        let link: string;
        if (voucher) {
          link = await helper("payment").withdrawByVoucher(
            voucher,
            selected?.id,
          );
          // A redeemed voucher cannot be used again.
          setVouchers((list) => list.filter((item) => item.id !== voucher.id));
        } else
          link = await helper("payment").withdrawByGiftCard(
            +amount,
            selected?.id,
          );

        setLink(link);
        setAmount("");
        setVoucher(undefined);

        ref.current?.next();
      },
      { finally: () => setLoading(false) },
    );
  }, [amount, safeRun, selected, voucher]);

  const availableCards = useMemo(() => {
    if (!searchText) return cards;
    return cards.filter((card) =>
      card.name.toLowerCase().includes(searchText.toLowerCase()),
    );
  }, [cards, searchText]);

  const isBuyable = useMemo(() => {
    if (voucher) return true;
    else return !isNaN(balanceInUSD) && +amount < balanceInUSD;
  }, [amount, balanceInUSD, voucher]);

  const tabs = useMemo(() => {
    const tabs = [
      {
        label: (
          <div className={"flex row gap4 center"}>
            <CryptoIcon />
            <p className={"bold"}>Crypto</p>
          </div>
        ),
        content: (
          <WithdrawCrypto
            networks={info?.networks || []}
            balance={balance}
            updatePolling={setForcePolling}
          />
        ),
      },
      {
        label: (
          <div className={"flex row gap4 center"}>
            <MoneyIcon />
            <p className={"bold"}>Gift card</p>
          </div>
        ),
        content: (
          <div className={"flex col gap32"}>
            <p className={clsx("small", styles.caption)}>
              When you start the process to redeem a gift card, your selected
              Swash balance will be automatically exchanged.
              <br />
              <br />
              If you get interrupted at some point in this process, your unused
              vouchers will be shown here for you to continue choosing your gift
              card later.
            </p>
            <div className={clsx("flex align-center gap16", styles.row)}>
              <img
                src={"/images/misc/top-gift-cards.webp"}
                alt={"Top gift card"}
                className={styles.top}
              />
              <Button
                text={"See available gift cards"}
                color={ButtonColors.TERTIARY}
                loading={loading}
                onClick={async () => {
                  setVoucher(undefined);
                  await onLoadAvailableGiftCards();
                }}
                endIcon={
                  <NextIcon
                    width={16}
                    height={16}
                    className={clsx("pointer rotate90", styles.svg)}
                  />
                }
              />
            </div>
            {vouchers.length > 0 ? (
              <div className={"flex col gap16"}>
                <div className={"flex row gap4 align-center"}>
                  <VoucherIcon
                    className={styles.voucherIcon}
                    aria-hidden={true}
                  />
                  <h3 className={styles.vouchers}>Unused vouchers</h3>
                </div>
                <WithdrawVouchers
                  vouchers={vouchers}
                  onUse={async (voucher: VoucherRes) => {
                    setVoucher(voucher);
                    setAmount(voucher.amount);
                    await onLoadAvailableGiftCards();
                  }}
                />
              </div>
            ) : null}
          </div>
        ),
      },
    ];

    return tabs;
  }, [balance, info?.networks, loading, onLoadAvailableGiftCards, vouchers]);

  const openDetails = () => {
    if (!ongoing || !info) return;
    const finished = ongoing.state === info.withdrawStates.length - 1;
    const explorer = info.networks.find(
      (network) => network.id === ongoing.networkId,
    )?.explorer;

    openDialog(
      <DialogBody>
        <h2 id={"dlg-withdrawal-title"} className={"card-title"}>
          Withdrawal details
        </h2>
        <div className={"inset flex col gap16"}>
          <div className={"card-head"}>
            <p className={"figure"}>
              {ongoing.amount} <small>{ongoing.token}</small>
            </p>
            <span
              className={clsx("chip", {
                "is-done": finished,
                "is-failed": !finished && ongoing.isError,
                "is-neutral": !finished && !ongoing.isError,
              })}
            >
              {finished
                ? "Finished"
                : ongoing.isError
                  ? "Failed"
                  : "Processing"}
            </span>
          </div>
          <StepperProgress
            steps={info.withdrawStates}
            status={
              finished ? "success" : ongoing.isError ? "error" : "pending"
            }
            activeStep={ongoing.state}
          />
        </div>
        <dl className={"detail-list"}>
          <div>
            <dt>Date</dt>
            <dd>{formatDate(ongoing.date, "MMM DD, YYYY · HH:mm")}</dd>
          </div>
          <div>
            <dt>Network</dt>
            <dd>{ongoing.network}</dd>
          </div>
          <div>
            <dt>Receiver</dt>
            <dd>
              <span title={ongoing.targetWallet}>
                {purgeString(ongoing.targetWallet)}
              </span>
              <CopyButton
                text={ongoing.targetWallet}
                label={"Copy receiver address"}
                message={SystemMessage.SUCCESSFULLY_COPIED_WALLET_ADDRESS}
              />
            </dd>
          </div>
          <div>
            <dt>Transaction</dt>
            <dd>
              {ongoing.transactionHash && ongoing.network ? (
                explorer ? (
                  <Link
                    url={explorer + ongoing.transactionHash}
                    external
                    newTab
                    className={"text-link"}
                  >
                    {purgeString(ongoing.transactionHash)}
                  </Link>
                ) : (
                  purgeString(ongoing.transactionHash)
                )
              ) : (
                <span className={"muted"}>Not sent yet</span>
              )}
            </dd>
          </div>
        </dl>
        <DialogFooter />
      </DialogBody>,
      "dlg-withdrawal-title",
    );
  };

  const finished =
    !!ongoing && !!info && ongoing.state === info.withdrawStates.length - 1;

  return (
    <div className={"board"}>
      <div className={"stack span-4 is-stretch"}>
        <section
          className={"surface-card is-mint flex col gap12"}
          aria-labelledby={"wallet-balance"}
        >
          <h2 id={"wallet-balance"} className={"eyebrow"}>
            Balance
          </h2>
          {status === "ready" ? (
            <>
              <p className={"figure"}>
                <CountUp value={balance} /> <small>SWASH</small>
              </p>
              <p>about ${formatFigure(balanceInUSD)}</p>
            </>
          ) : (
            <p className={styles.state}>
              {status === "loading" ? "Loading…" : "Unavailable right now"}
            </p>
          )}
          <p className={"small"}>This number updates every 48 hours.</p>
          <Link url={DASHBOARD_PATHS.history} className={"text-link"}>
            See history
            <NextIcon
              className={clsx("rotate90", styles.arrow)}
              aria-hidden={true}
            />
          </Link>
        </section>
        <WalletOffers />
        {(profileLeft ?? 0) > 0 ? (
          <Link
            url={DASHBOARD_PATHS.profile}
            className={clsx("surface-card is-attn", styles.reminder)}
          >
            <span>
              <span className={"attn-mark"} aria-hidden={true} />
              <strong>Finish your profile</strong> · {profileLeft} left
            </span>
            <NextIcon
              className={clsx("rotate90", styles.arrow)}
              aria-hidden={true}
            />
          </Link>
        ) : null}
        {ongoing && info?.withdrawStates ? (
          <section
            className={"surface-card flex col gap16"}
            aria-labelledby={"wallet-latest"}
          >
            <div className={"card-head"}>
              <h2 id={"wallet-latest"} className={"card-title"}>
                Latest withdrawal
              </h2>
              <span
                className={clsx("chip", {
                  "is-done": finished,
                  "is-failed": !finished && ongoing.isError,
                  "is-neutral": !finished && !ongoing.isError,
                })}
              >
                {finished
                  ? "Finished"
                  : ongoing.isError
                    ? "Failed"
                    : "Processing"}
              </span>
            </div>
            <StepperProgress
              steps={info.withdrawStates}
              status={
                finished ? "success" : ongoing.isError ? "error" : "pending"
              }
              activeStep={ongoing.state}
            />
            <div>
              <button
                type={"button"}
                className={"text-link"}
                onClick={openDetails}
              >
                View details
                <NextIcon
                  className={clsx("rotate90", styles.arrow)}
                  aria-hidden={true}
                />
              </button>
            </div>
          </section>
        ) : null}
        {ongoingChecked ? null : (
          // The latest withdrawal's shape: title, steps and link. It has no
          // words, because an ad follows when there is no withdrawal.
          <div className={"surface-card flex col gap16"}>
            <div className={"card-head"}>
              <Skeleton width={"55%"} height={"1.5rem"} />
              <Skeleton width={"5rem"} height={"1.75rem"} />
            </div>
            <Skeleton
              width={"100%"}
              height={"3.5rem"}
              borderRadius={"var(--radius-small)"}
            />
            <Skeleton width={"35%"} height={"1rem"} />
          </div>
        )}
        {/* The ad shows only without a latest withdrawal (ADR 0044). */}
        {ongoingChecked && !(ongoing && info?.withdrawStates) ? (
          <PageAd size={"rectangle"} />
        ) : null}
      </div>
      <section
        className={"surface-card span-8"}
        aria-labelledby={"wallet-withdraw"}
      >
        <MultiPageView ref={ref}>
          <div className={"flex col gap24"}>
            <h2 id={"wallet-withdraw"} className={"card-title"}>
              Withdraw
            </h2>
            <MultiTabView
              tabs={tabs}
              label={"Withdraw method"}
              value={withdrawTab}
              onTabChange={setWithdrawTab}
            />
          </div>
          <div className={"flex col gap32"}>
            <div className={"flex col gap24"}>
              <div className={"flex align-center gap16"}>
                <BackIcon
                  className={clsx("pointer rotate270", styles.svg)}
                  onClick={() => {
                    ref.current?.back();
                  }}
                />
                <h6>See available gift cards</h6>
              </div>
              <Select
                label={"Select Country"}
                value={country}
                onChange={setCountry}
                items={countries}
              />
              {voucher ? null : (
                <Select
                  label={"Select amount to redeem"}
                  value={amount}
                  onChange={setAmount}
                  items={values}
                />
              )}
            </div>
            <Button
              text={"See available gift cards"}
              disabled={!country || !amount}
              loading={loading}
              onClick={onLoadFilteredGiftCard}
            />
          </div>
          <div className={"flex col gap32"}>
            <div className={"flex col gap24"}>
              <div className={"flex align-center gap16"}>
                <BackIcon
                  className={clsx("pointer rotate270", styles.svg)}
                  onClick={() => {
                    ref.current?.back();
                  }}
                />
                <h6>Choose a gift card</h6>
              </div>
              <Input
                label={"Search"}
                name={"search"}
                placeholder={"Search gift cards"}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                endAdornment={<SearchEndAdornment />}
              />
              <div className={styles.companies}>
                {availableCards.map((item) => {
                  return (
                    <div
                      key={item.name}
                      className={clsx(
                        "flex align-center justify-between pointer",
                        styles.company,
                      )}
                      onClick={() => {
                        if (item.id !== selected?.id) setSelected(item);
                        else setSelected(undefined);
                      }}
                    >
                      <div className={"flex align-center gap20"}>
                        <img src={item.imagePath} alt={item.name} />
                        <p className={"bold"}>{item.name}</p>
                      </div>
                      <CheckIcon
                        className={clsx({ hide: item.id !== selected?.id })}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
            <Button
              text={
                isBuyable
                  ? "Continue to the gift card checkout"
                  : "Insufficient balance to checkout"
              }
              disabled={!selected || !isBuyable}
              loading={loading}
              onClick={onClickPurchaseGiftCard}
            />
          </div>
          <div className={"flex col gap32"}>
            <div className={"flex align-center gap16"}>
              <h6>Congratulations</h6>
            </div>
            <div className={"flex col center gap24"}>
              <Illustration
                name={"thumbs-up"}
                width={160}
                height={160}
                aria-hidden={true}
              />
              <p className={"text-center"}>
                Your Gift Card is on its way! Click below to continue.
              </p>
              <Button
                color={ButtonColors.SECONDARY}
                text={"Open gift card page"}
                onClick={() => {
                  setLink("");
                  ref.current?.back(3);
                  loadVouchers();
                }}
                link={{
                  url: link,
                  external: true,
                  newTab: true,
                }}
              />
            </div>
          </div>
        </MultiPageView>
      </section>
    </div>
  );
}
