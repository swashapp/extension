import { ReactNode } from "react";

import { Button } from "@/ui/components/button/button";
import { DialogBody, DialogFooter } from "@/ui/components/dialog/dialog";

export const VERIFIED_USERS_ONLY_TITLE = "dlg-verified-only-title";

// Open with `openDialog(..., VERIFIED_USERS_ONLY_TITLE)`.
export function VerifiedUsersOnly(props: {
  header: string;
  body: ReactNode;
  // Starts phone verification, the check that unlocks withdrawal.
  onVerify: () => void;
}): ReactNode {
  return (
    <DialogBody>
      <h2 id={VERIFIED_USERS_ONLY_TITLE} className={"card-title"}>
        {props.header}
      </h2>
      <div className={"flex col gap12"}>{props.body}</div>
      <DialogFooter>
        <Button text={"Verify phone"} onClick={props.onVerify} />
      </DialogFooter>
    </DialogBody>
  );
}
