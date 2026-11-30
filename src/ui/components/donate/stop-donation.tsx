import { ReactNode, useState } from "react";

import { SystemMessage } from "@/enums/message.enum";
import { helper } from "@/helper";
import { GetCharityInfoRes } from "@/types/api/charity.type";
import { OngoingDonationRes } from "@/types/api/donation.type";
import { Button } from "@/ui/components/button/button";
import { DialogBody, DialogFooter } from "@/ui/components/dialog/dialog";
import { closePopup } from "@/ui/components/popup/popup";
import { toastMessage } from "@/ui/components/toast/toast-message";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";

export const STOP_DIALOG_TITLE = "dlg-stop-donation-title";

// Stop an ongoing donation: the same layout as the other confirm dialogs.
export function StopDonation({
  charity,
  ongoing,
  onStop,
}: {
  charity: GetCharityInfoRes;
  ongoing: OngoingDonationRes;
  onStop?: () => void;
}): ReactNode {
  const { safeRun } = useErrorHandler();
  const [loading, setLoading] = useState<boolean>(false);

  return (
    <DialogBody>
      <h2 id={STOP_DIALOG_TITLE} className={"card-title"}>
        Stop this donation?
      </h2>
      <p className={"muted"}>
        Swash stops giving a share of your earnings from today. You can start
        again at any time.
      </p>
      <dl className={"detail-list"}>
        <div>
          <dt>Charity</dt>
          <dd>{charity.name}</dd>
        </div>
        <div>
          <dt>Donation type</dt>
          <dd>Ongoing</dd>
        </div>
        <div>
          <dt>Share of your daily earnings</dt>
          <dd>{ongoing.portion}% per day</dd>
        </div>
      </dl>
      <DialogFooter>
        <Button
          text={"Stop donating"}
          loading={loading}
          onClick={() => {
            setLoading(true);
            safeRun(
              async () => {
                await helper("user").removeOngoingDonation(ongoing.id);
                if (onStop) onStop();
                toastMessage(
                  "success",
                  SystemMessage.SUCCESSFULLY_STOP_ONGOING_DONATION,
                );
                closePopup();
              },
              {
                finally: () => {
                  setLoading(false);
                },
              },
            );
          }}
        />
      </DialogFooter>
    </DialogBody>
  );
}
