import { ReactNode, useState } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { helper } from "@/helper";
import { WEBSITE_URLs } from "@/paths";
import { Button } from "@/ui/components/button/button";
import { DialogBody } from "@/ui/components/dialog/dialog";
import { closePopup, showPopup } from "@/ui/components/popup/popup";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";

import styles from "./consent.module.css";

const TITLE = "consent-title";

function PageLink({ url, children }: { url: string; children: ReactNode }) {
  return (
    <a
      className={"inline-link"}
      href={url}
      target={"_blank"}
      rel={"noreferrer"}
    >
      {children}
    </a>
  );
}

// The consent question. Its answer is the Swash switch: Accept turns Swash on
// in this browser and Decline turns it off (ADR 0055). The data partner approved
// this wording. Do not change it without a new approval.
export function Consent({
  onSaved,
}: {
  onSaved: (accepted: boolean) => void | Promise<void>;
}): ReactNode {
  const { safeRun } = useErrorHandler();
  const [saving, setSaving] = useState(false);

  const answer = (accepted: boolean) => {
    setSaving(true);
    safeRun(
      async () => {
        await helper("coordinator").set("isActive", accepted);
        await onSaved(accepted);
      },
      { finally: () => setSaving(false) },
    );
  };

  return (
    <div className={styles.consent}>
      <div className={"flex col gap4"}>
        <h2 id={TITLE} className={styles.title}>
          Welcome to Swash
        </h2>
        <p className={"bold"}>Passive Earning &amp; Data Usage</p>
      </div>
      <div className={"flex col gap12"}>
        <p>
          Swash provides Passive Earning to help you earn rewards from the data
          you create as you browse.
        </p>
        <p>
          To provide this service, we collect and process browsing information,
          including visited URLs, advertisements and ad interactions,
          clickstream data, IP addresses, and related web activity. Once
          enabled, Passive Earning operates continuously.
        </p>
        <p>
          We assign a unique identifier to your extension to support the
          services and manage data processing.
        </p>
      </div>
      <div className={"flex col gap8"}>
        <h3 className={styles.heading}>Data Sharing &amp; Market Research</h3>
        <p>
          By accepting, you allow SwashData Tech Oy and its affiliated companies
          to process browsing information and share data and insights with third
          parties for market research, including insights about websites visited
          and advertising interactions, as described in our{" "}
          <PageLink url={WEBSITE_URLs.privacy}>Privacy Policy</PageLink>.
        </p>
      </div>
      <div className={"flex col gap8"}>
        <h3 className={styles.heading}>Key Points</h3>
        <ul className={styles.points}>
          <li>
            Sharing is optional; you can withdraw consent anytime in privacy
            settings.
          </li>
          <li>
            We use aggregated insights to power our affiliate &amp; partners
            products and services.
          </li>
        </ul>
      </div>
      {/* Always on screen, so the answer never hides below a short window. */}
      <div className={styles.answer}>
        <div className={"flex col gap8"}>
          <p className={"bold"}>
            By clicking “Accept” you agree to the data usage as described here
            and in the{" "}
            <PageLink url={WEBSITE_URLs.privacy}>Privacy Policy</PageLink>.
          </p>
          <p>
            By using Swash, you confirm that you are 18 or older and agree to
            the <PageLink url={WEBSITE_URLs.terms}>Terms of Use</PageLink>.
          </p>
        </div>
        <div className={styles.actions}>
          <Button
            text={"Decline"}
            className={"full-width-button"}
            color={ButtonColors.SECONDARY}
            disabled={saving}
            onClick={() => answer(false)}
          />
          <Button
            text={"Accept"}
            className={"full-width-button"}
            disabled={saving}
            onClick={() => answer(true)}
          />
        </div>
      </div>
    </div>
  );
}

// Opens the consent question and resolves with the answer once it is saved
// and the dialog is closed. The dialog stays until then.
export function askForConsent(): Promise<boolean> {
  return new Promise((resolve) => {
    showPopup({
      closable: false,
      closeOnBackDropClick: false,
      size: "custom",
      labelledBy: TITLE,
      content: (
        <DialogBody wide>
          <Consent
            onSaved={(accepted) => {
              closePopup();
              resolve(accepted);
            }}
          />
        </DialogBody>
      ),
    });
  });
}
