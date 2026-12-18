import clsx from "clsx";
import { ReactNode, useContext } from "react";
import CopyToClipboard from "react-copy-to-clipboard";

import { ButtonColors } from "@/enums/button.enum";
import { SystemMessage } from "@/enums/message.enum";
import { SUPPORT_URLS, WEBSITE_URLs } from "@/paths";
import { Illustration } from "@/ui/components/art/illustration-symbol";
import { Button } from "@/ui/components/button/button";
import { Link } from "@/ui/components/link/link";
import { toastMessage } from "@/ui/components/toast/toast-message";
import { DashboardContext } from "@/ui/context/dashboard.context";
import { HelpGuides, HelpItems } from "@/ui/data/help-items";
import { getAppVersion } from "@/utils/browser.util";
import { purgeString } from "@/utils/string.util";
import ArrowIcon from "~/images/icons/arrow-1.svg?react";
import CopyIcon from "~/images/icons/copy.svg?react";

import styles from "./help.module.css";

export function Help(): ReactNode {
  const { account } = useContext(DashboardContext);

  return (
    <div className={"board"}>
      {HelpItems.map(({ title, text, symbol, tone, link }, index) => (
        <Link
          url={link}
          external
          newTab
          key={`help-topic-${index}`}
          className={clsx("surface-card span-4", tone, styles.topic)}
        >
          <span className={styles.badge}>
            <Illustration name={symbol} width={44} height={44} />
          </span>
          <span className={"flex col gap4"}>
            <span className={clsx("card-title", styles.topicTitle)}>
              {title}
            </span>
            <span className={styles.topicText}>{text}</span>
          </span>
        </Link>
      ))}

      {/* The version and legal links sit right under the Contact card. */}
      <div className={clsx("span-6", styles.contactColumn)}>
        <section
          className={"surface-card flex col gap16"}
          aria-labelledby={"help-contact"}
        >
          <h2 id={"help-contact"} className={"card-title"}>
            Contact Swash
          </h2>
          <p>
            Can’t find your answer? Submit a support request and someone will
            get back to you within 48 hours.
          </p>
          <div>
            <Button
              text={"Send a support request"}
              color={ButtonColors.PRIMARY}
              link={{
                url: SUPPORT_URLS.submitTicket,
                external: true,
                newTab: true,
              }}
            />
          </div>
          {account.wallet ? (
            <p className={clsx("small muted flex align-center gap4 wrap")}>
              Add your wallet address to the request:{" "}
              <span className={styles.wallet}>
                {purgeString(account.wallet)}
              </span>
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
            </p>
          ) : null}
        </section>
        <p className={clsx("small muted", styles.footline)}>
          Swash {getAppVersion()} ·{" "}
          <Link
            url={WEBSITE_URLs.privacy}
            external
            newTab
            className={"inline-link"}
          >
            Privacy Policy
          </Link>{" "}
          ·{" "}
          <Link
            url={WEBSITE_URLs.terms}
            external
            newTab
            className={"inline-link"}
          >
            Terms of Service
          </Link>
        </p>
      </div>

      <section
        className={"surface-card span-6 flex col gap8"}
        aria-labelledby={"help-guides"}
      >
        <h2 id={"help-guides"} className={"card-title"}>
          Guides
        </h2>
        <ul className={styles.guides}>
          {HelpGuides.map(({ title, link }) => (
            <li key={title}>
              <Link url={link} external newTab className={styles.guide}>
                <span>{title}</span>
                <ArrowIcon
                  className={clsx("rotate90", styles.guideArrow)}
                  aria-hidden={true}
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
