import clsx from "clsx";
import { ReactNode } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { helper } from "@/helper";
import { GetCharityInfoRes } from "@/types/api/charity.type";
import { OngoingDonationRes } from "@/types/api/donation.type";
import { Button } from "@/ui/components/button/button";
import { FavButton } from "@/ui/components/button/fav";
import { openDialog } from "@/ui/components/dialog/dialog";
import { DONATE_DIALOG_TITLE, Donate } from "@/ui/components/donate/donate";
import {
  STOP_DIALOG_TITLE,
  StopDonation,
} from "@/ui/components/donate/stop-donation";
import { Link } from "@/ui/components/link/link";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";

import styles from "./charity.module.css";

// One charity, as a card in the grid or a row in the list (ADR 0018).
export function Charity({
  charity,
  favorite,
  ongoing,
  className,
  layout = "grid",
  onDonate,
  onStop,
}: {
  charity: GetCharityInfoRes;
  favorite: boolean;
  ongoing?: OngoingDonationRes;
  className?: string;
  layout?: "grid" | "list";
  onDonate?: (ongoing: OngoingDonationRes) => void;
  onStop?: () => void;
}): ReactNode {
  const { safeRun } = useErrorHandler();
  const fav = (
    <FavButton
      enable={favorite}
      label={`Favourite ${charity.name}`}
      onClick={async (status: boolean) =>
        Boolean(
          await safeRun(async () => {
            if (status)
              await helper("preferences").addCharityToFavorite(charity.id);
            else
              await helper("preferences").removeCharityToFavorite(charity.id);
            return true;
          }),
        )
      }
    />
  );
  const chip = ongoing ? (
    <span className={clsx("chip is-done", styles.chip)}>
      Ongoing · {ongoing.portion}% per day
    </span>
  ) : null;
  const actions = (
    <div className={clsx("flex align-center gap16 wrap", styles.actions)}>
      {ongoing ? (
        <Button
          text={"Stop donating"}
          color={ButtonColors.SECONDARY}
          onClick={() =>
            openDialog(
              <StopDonation
                charity={charity}
                ongoing={ongoing}
                onStop={onStop}
              />,
              STOP_DIALOG_TITLE,
            )
          }
        />
      ) : (
        <Button
          text={"Donate"}
          onClick={() =>
            openDialog(
              <Donate charity={charity} onDonate={onDonate} />,
              DONATE_DIALOG_TITLE,
            )
          }
        />
      )}
      <Link
        url={charity.website}
        external
        newTab
        className={"text-link"}
        ariaLabel={`Website of ${charity.name}`}
      >
        Website
      </Link>
    </div>
  );

  if (layout === "list")
    return (
      <article
        className={clsx("surface-card", styles.row, className)}
        aria-labelledby={`charity-${charity.id}`}
      >
        <img src={charity.logo} alt={""} className={styles.rowLogo} />
        <div className={clsx("flex col gap4", styles.rowText)}>
          <div className={"flex align-center gap8 wrap"}>
            <h3 id={`charity-${charity.id}`} className={"card-title"}>
              {charity.name}
            </h3>
            {chip}
          </div>
          <p className={"small muted"}>{charity.location}</p>
          <p className={styles.clamp}>{charity.description}</p>
        </div>
        <div className={styles.rowSide}>
          {fav}
          {actions}
        </div>
      </article>
    );

  return (
    <article
      className={clsx("surface-card flex col gap16", styles.card, className)}
      aria-labelledby={`charity-${charity.id}`}
    >
      <div className={clsx("relative", styles.banner)}>
        <img src={charity.banner} alt={""} className={styles.cover} />
        <img
          src={charity.logo}
          alt={""}
          className={clsx("absolute", styles.logo)}
        />
        <div className={clsx("absolute", styles.fav)}>{fav}</div>
        {chip ? (
          <div className={clsx("absolute", styles.ongoing)}>{chip}</div>
        ) : null}
      </div>
      <div className={"flex col gap4"}>
        <h3 id={`charity-${charity.id}`} className={"card-title"}>
          {charity.name}
        </h3>
        <p className={"small muted"}>{charity.location}</p>
      </div>
      <p>{charity.description}</p>
      {actions}
    </article>
  );
}
