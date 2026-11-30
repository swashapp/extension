import { Slider } from "@mui/material";
import { styled } from "@mui/material/styles";
import clsx from "clsx";
import {
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import CopyToClipboard from "react-copy-to-clipboard";
import {
  EmailShareButton,
  FacebookShareButton,
  LinkedinShareButton,
  TwitterShareButton,
} from "react-share";

import { ButtonColors } from "@/enums/button.enum";
import { SystemMessage } from "@/enums/message.enum";
import { helper } from "@/helper";
import { DASHBOARD_PATHS, SUPPORT_URLS, WEBSITE_URLs } from "@/paths";
import { ReferralLinkRes, ReferralSummaryRes } from "@/types/api/referral.type";
import { MultiPageRef } from "@/types/ui.type";
import { SupportingArt } from "@/ui/components/art/supporting-art";
import { Button } from "@/ui/components/button/button";
import { Checkbox } from "@/ui/components/checkbox/checkbox";
import { CopyEndAdornment } from "@/ui/components/input/end-adornments/copy-end-adornment";
import { Input } from "@/ui/components/input/input";
import { Link } from "@/ui/components/link/link";
import { MultiPageView } from "@/ui/components/multi-page-view/multi-page-view";
import { toastMessage } from "@/ui/components/toast/toast-message";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";
import { BalanceInitValue, purgeNumber } from "@/utils/string.util";

import styles from "./invite-friends.module.css";

const referralMessage = "Use my referral link to earn as you surf with Swash:";

// The bonus split as one bar: mint is your share, lilac your friend's, and
// the white handle sits on the boundary (ADR 0012 follow-up).
const CustomSlider = styled(Slider)(() => ({
  height: 56,
  padding: "0 !important",
  borderRadius: 999,
  "& .MuiSlider-rail": {
    backgroundColor: "var(--color-purple)",
    opacity: 1,
    borderRadius: 999,
  },
  "& .MuiSlider-track": {
    border: 0,
    backgroundColor: "var(--color-mint)",
    borderRadius: "999px 0 0 999px",
  },
  "& .MuiSlider-thumb": {
    width: 40,
    height: 40,
    backgroundColor: "var(--color-white)",
    border: "2px solid var(--color-jet-black)",
    boxShadow: "0 4px 12px #14141433",
    zIndex: 2,
    "&::before": { boxShadow: "none" },
    "&:hover, &.Mui-active": {
      boxShadow: "0 0 0 8px rgba(20, 20, 20, 0.12)",
    },
    "&.Mui-focusVisible": {
      boxShadow: "none",
      outline: "3px solid var(--color-focus)",
      outlineOffset: 3,
    },
  },
}));

function ReferralLinksTable({
  links,
  onAddClick,
  onDefaultChange,
}: {
  links: ReferralLinkRes[];
  onAddClick: () => void;
  onDefaultChange: (link: ReferralLinkRes) => void;
}) {
  return (
    <div key={`link-list`} className={clsx("flex col gap24", styles.referrals)}>
      <div className={"card-head"}>
        <h2 id={"invite-links"} className={"card-title"}>
          Your links
        </h2>
        <Button
          text={"New link"}
          color={ButtonColors.SECONDARY}
          onClick={onAddClick}
        />
      </div>
      <div className={"flex col gap40"}>
        <div
          className={clsx("flex align-center justify-between", styles.header)}
        >
          <p className={"small muted"}>
            Remaining number of promotional links to be created:{" "}
            <span className={"bold"}>{5 - links.length}</span>
          </p>
        </div>
        <table className={styles.links}>
          <thead>
            <tr>
              <th>
                <p className={"bold"}>Title</p>
              </th>
              <th>
                <p className={"bold"}>Your % / Referee&apos;s %</p>
              </th>
              <th>
                <p className={"bold"}>Friends</p>
              </th>
              <th>
                <p className={"bold"}>Code</p>
              </th>
              <th>
                <p className={"bold"}>Action</p>
              </th>
            </tr>
          </thead>
          <tbody>
            {links.map((row, index) => (
              <tr key={index}>
                <td>
                  <p>{row.title}</p>
                </td>
                <td>
                  <p>{`${row.referral_share} / ${100 - row.referral_share}`}</p>
                </td>
                <td>
                  <p>{row.registrations}</p>
                </td>
                <td>
                  <p>{row.code}</p>
                </td>
                <td>
                  <div className={"flex align-center gap16 justify-end"}>
                    {row.is_default ? (
                      <span className={"chip is-done"}>Default</span>
                    ) : (
                      <button
                        type={"button"}
                        className={"text-link"}
                        onClick={() => {
                          onDefaultChange(row);
                        }}
                      >
                        Set as default
                      </button>
                    )}
                    <CopyToClipboard
                      text={`${WEBSITE_URLs.download}?referral_code=${row.code}`}
                    >
                      <button
                        type={"button"}
                        className={"text-link"}
                        onClick={() =>
                          toastMessage(
                            "success",
                            SystemMessage.SUCCESSFULLY_COPIED,
                          )
                        }
                      >
                        Copy link
                      </button>
                    </CopyToClipboard>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className={clsx("flex row wrap gap20", styles.content)}>
          {links.map((row, index) => (
            <div className={clsx("flex col gap24", styles.box)} key={index}>
              <div className={"flex align-center justify-between"}>
                <p className={"large bold"}>{row.title}</p>
              </div>
              <div className={"flex col gap12"}>
                <div className={"flex align-center justify-between"}>
                  <p className={"bold"}>Code</p>
                  <p>{row.code}</p>
                </div>
                <div className={"flex align-center justify-between"}>
                  <p className={"bold"}>
                    You receive/
                    <br />
                    Your referee
                  </p>
                  <p>{`${row.referral_share} / ${100 - row.referral_share}`}</p>
                </div>
                <div className={"flex align-center justify-between"}>
                  <p className={"bold"}>Friends</p>
                  <p>{row.registrations}</p>
                </div>
              </div>
              <div className={"flex gap12 center"}>
                <Button
                  text={"Set as default"}
                  color={ButtonColors.TERTIARY}
                  disabled={row.is_default}
                  className={"bold pointer full-width-button"}
                  onClick={() => {
                    onDefaultChange(row);
                  }}
                />
                <CopyToClipboard
                  text={`${WEBSITE_URLs.download}?referral_code=${row.code}`}
                >
                  <Button
                    text={"Copy link"}
                    className={"bold pointer full-width-button"}
                    color={ButtonColors.TERTIARY}
                    onClick={() =>
                      toastMessage("success", SystemMessage.SUCCESSFULLY_COPIED)
                    }
                  />
                </CopyToClipboard>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AddReferralLink({
  loading,
  onBack,
  onSubmit,
}: {
  loading: boolean;
  onBack: () => void;
  onSubmit: (title: string, percentage: number, isDefault: boolean) => void;
}) {
  const [title, setTitle] = useState("");
  const [percentage, setPercentage] = useState(20);
  const [isDefault, setIsDefault] = useState(false);

  return (
    <div
      key={"add-referral"}
      className={clsx("flex col gap24 full-fields", styles.add)}
    >
      <div className={"flex col gap8"}>
        <h2 className={"card-title"}>New referral link</h2>
        <p className={"muted"}>
          Choose how the referral bonus is shared between you and the friends
          who join with this link.
        </p>
      </div>
      <Input
        label={"Link name"}
        placeholder={"For example, Friends and family"}
        value={title}
        onChange={(event) => {
          setTitle(event.target.value);
        }}
      />
      <div className={"flex col gap12"}>
        <p className={styles.legend} id={"share-label"}>
          Bonus split
        </p>
        <div className={styles.splitBar}>
          <CustomSlider
            value={percentage}
            onChange={(_, value) => {
              const v = Array.isArray(value) ? value[0] : value;
              setPercentage(Math.max(20, v));
            }}
            step={10}
            min={0}
            max={100}
            slotProps={{ input: { "aria-labelledby": "share-label" } }}
            getAriaValueText={(value) =>
              `You get ${value}%, your friend gets ${100 - value}%`
            }
          />
          <span
            className={clsx(styles.splitLabel, styles.left)}
            aria-hidden={true}
          >
            You · {percentage}%
          </span>
          <span
            className={clsx(styles.splitLabel, styles.right)}
            aria-hidden={true}
          >
            Your friend · {100 - percentage}%
          </span>
        </div>
        <p className={"small muted"}>
          Drag to change the split. You keep at least 20%.
        </p>
      </div>
      <Checkbox
        checked={isDefault}
        onChange={(event) => {
          setIsDefault(event.target.checked);
        }}
        label={<p>Make this my default link</p>}
      />
      <div className={"flex wrap gap12"}>
        <Button
          text={"Create link"}
          loading={loading}
          disabled={!title.trim()}
          onClick={() => {
            onSubmit(title, percentage, isDefault);
          }}
        />
        <Button text={"Back"} color={ButtonColors.SECONDARY} onClick={onBack} />
      </div>
    </div>
  );
}

function ReferralLinks({ onDefaultChange }: { onDefaultChange: () => void }) {
  const ref = useRef<MultiPageRef>();
  const { safeRun } = useErrorHandler();

  const [loading, setLoading] = useState<boolean>(false);
  const [links, setLinks] = useState<ReferralLinkRes[]>([]);

  const updateDefaultLink = useCallback(
    (link: ReferralLinkRes) => {
      setLinks((prev) =>
        prev.map((row) => ({
          ...row,
          is_default: row.id === link.id,
        })),
      );
      onDefaultChange();
    },
    [onDefaultChange],
  );

  useEffect(() => {
    safeRun(async () => {
      const links = await helper("user").getReferralLinks();
      setLinks(links);
    }).then();
  }, [safeRun]);

  return (
    <MultiPageView ref={ref}>
      <ReferralLinksTable
        links={links}
        onAddClick={() => {
          ref.current?.next();
        }}
        onDefaultChange={async (link: ReferralLinkRes) => {
          await safeRun(
            async () => {
              setLoading(true);
              await helper("user").setDefaultReferralLink(link.id);
              updateDefaultLink(link);
              toastMessage(
                "success",
                SystemMessage.SUCCESSFULLY_ADDED_REFERRAL_LINK,
              );
            },
            {
              finally: () => {
                setLoading(false);
              },
            },
          );
        }}
      />
      <AddReferralLink
        loading={loading}
        onBack={() => {
          ref.current?.back();
        }}
        onSubmit={async (
          title: string,
          percentage: number,
          isDefault: boolean,
        ) => {
          await safeRun(
            async () => {
              setLoading(true);
              const link = await helper("user").addReferralLink(
                title,
                percentage,
                isDefault,
              );
              setLinks((prev) => [...prev, link]);
              if (isDefault) updateDefaultLink(link);
              toastMessage(
                "success",
                SystemMessage.SUCCESSFULLY_ADDED_REFERRAL_LINK,
              );
            },
            {
              finally: () => {
                setLoading(false);
              },
            },
          );
          ref.current?.back();
        }}
      />
    </MultiPageView>
  );
}

// The three referral campaigns, shown together instead of behind tabs.
const WAYS_TO_EARN = [
  {
    title: "Revenue sharing",
    text: "Revenue-sharing for you and your friends. Check out the link below for a detailed breakdown on how it all works.",
    url: WEBSITE_URLs.invite,
  },
  {
    title: "Monthly prize",
    text: "Be in to win the monthly 2000 SWASH prize for making the most referrals this month!",
    url: SUPPORT_URLS.monthlyReferral,
  },
  {
    title: "Limited campaigns",
    text: "When a Limited campaign is live, you can read about the terms and how to get involved here. Until then, be sure to make the most of the Monthly and Revenue-Sharing campaigns!",
    url: SUPPORT_URLS.limitedReferral,
  },
];

export function InviteFriends(): ReactNode {
  const { safeRun } = useErrorHandler();

  const [rewards, setRewards] = useState<string>(BalanceInitValue);
  const [summary, setSummary] = useState<ReferralSummaryRes>({
    registrations: 0,
  });

  const updateSummary = useCallback(async () => {
    await safeRun(async () => {
      const summary = await helper("user").getReferralSummary();
      setSummary(summary);
    });
  }, [safeRun]);

  useEffect(() => {
    updateSummary().then();

    safeRun(async () => {
      const { reward } = await helper("payment").getReferralReward();
      setRewards(reward);
    }).then();
  }, [safeRun, updateSummary]);

  const defaultLink = useMemo(
    () =>
      summary.default_link?.code
        ? `${WEBSITE_URLs.download}?referral_code=${summary.default_link?.code}`
        : "",
    [summary.default_link?.code],
  );

  return (
    <div className={"board"}>
      <div className={"stack span-8"}>
        <section
          className={"surface-card flex col gap16 full-fields"}
          aria-labelledby={"invite-link"}
        >
          <h2 id={"invite-link"} className={"card-title"}>
            Your referral link
          </h2>
          <p>
            Share your referral link to bring your friends to Swash. Set your %
            and earn endlessly when your friends earn!
          </p>
          <Input
            name={"referral"}
            label={"Your referral link"}
            value={
              defaultLink
                ? defaultLink
                : "You should set a default referral link"
            }
            disabled={true}
            endAdornment={<CopyEndAdornment value={defaultLink} />}
          />
          <div className={"flex col gap8"}>
            <p className={"small bold"}>Share on</p>
            <div className={"flex wrap gap8"}>
              <TwitterShareButton
                url={defaultLink}
                title={referralMessage}
                className={clsx(styles.share, styles.x)}
                resetButtonStyle={false}
              >
                <img src={"/images/logos/x.png"} alt={""} />X
              </TwitterShareButton>
              <FacebookShareButton
                url={defaultLink}
                title={referralMessage}
                className={clsx(styles.share, styles.facebook)}
                resetButtonStyle={false}
              >
                <img src={"/images/logos/facebook.png"} alt={""} />
                Facebook
              </FacebookShareButton>
              <LinkedinShareButton
                url={defaultLink}
                summary={referralMessage}
                className={clsx(styles.share, styles.linkedin)}
                resetButtonStyle={false}
              >
                <img src={"/images/logos/linkedin.png"} alt={""} />
                LinkedIn
              </LinkedinShareButton>
              <EmailShareButton
                url={defaultLink}
                subject={"My Referral Link"}
                body={referralMessage}
                className={clsx(styles.share, styles.email)}
                resetButtonStyle={false}
              >
                <img src={"/images/logos/email.png"} alt={""} />
                Email
              </EmailShareButton>
            </div>
          </div>
        </section>
        <section
          className={"surface-card flex col gap16"}
          aria-labelledby={"invite-links"}
        >
          <ReferralLinks onDefaultChange={updateSummary} />
        </section>
      </div>
      <div className={"stack span-4"}>
        <section
          className={"surface-card is-lilac flex col gap8"}
          aria-labelledby={"invite-bonus"}
        >
          <div className={"card-art"} aria-hidden={true}>
            <SupportingArt scene={"friends"} />
          </div>
          <h2 id={"invite-bonus"} className={"eyebrow"}>
            Referral bonus
          </h2>
          <p className={"figure"}>
            {rewards === BalanceInitValue ? (
              <span className={styles.loading}>{rewards}</span>
            ) : (
              <>
                {purgeNumber(`${rewards}`)} <small>SWASH</small>
              </>
            )}
          </p>
          <p>Invited friends: {summary.registrations}</p>
          <p className={"small"}>
            Swash has anti-fraud measures to combat fake users. Only genuine
            referrals will be reflected here.
          </p>
          <Link
            url={`${DASHBOARD_PATHS.history}?tab=referral-bonuses`}
            className={"text-link"}
          >
            See each bonus
          </Link>
        </section>
        <section
          className={"surface-card is-lime flex col gap16"}
          aria-labelledby={"invite-ways"}
        >
          <h2 id={"invite-ways"} className={"card-title"}>
            Ways to earn
          </h2>
          <ul className={styles.ways}>
            {WAYS_TO_EARN.map((way) => (
              <li key={way.title} className={clsx("flex col gap4", styles.way)}>
                <h3 className={styles.wayTitle}>{way.title}</h3>
                <p className={styles.wayText}>{way.text}</p>
                <Link
                  url={way.url}
                  external
                  newTab
                  className={styles.more}
                  ariaLabel={`Learn more about ${way.title.toLowerCase()}`}
                >
                  Learn more
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
