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

import styles from "./charity.module.css";

export function Charity({
  charity,
  favorite,
  ongoing,
  className,
  onDonate,
  onStop,
}: {
  charity: GetCharityInfoRes;
  favorite: boolean;
  ongoing?: OngoingDonationRes;
  className?: string;
  onDonate?: (ongoing: OngoingDonationRes) => void;
  onStop?: () => void;
}): ReactNode {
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
        <div className={clsx("absolute", styles.fav)}>
          <FavButton
            enable={favorite}
            label={`Favourite ${charity.name}`}
            onClick={async (status: boolean) => {
              if (status)
                await helper("preferences").addCharityToFavorite(charity.id);
              else
                await helper("preferences").removeCharityToFavorite(charity.id);
            }}
          />
        </div>
        {ongoing ? (
          <span className={clsx("chip is-done absolute", styles.ongoing)}>
            Ongoing · {ongoing.portion}% per day
          </span>
        ) : null}
      </div>
      <div className={"flex col gap4"}>
        <h3 id={`charity-${charity.id}`} className={"card-title"}>
          {charity.name}
        </h3>
        <p className={"small muted"}>{charity.location}</p>
      </div>
      <p>{charity.description}</p>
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
    </article>
  );
}
