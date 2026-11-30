import { ReactNode } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { Button } from "@/ui/components/button/button";
import { closePopup } from "@/ui/components/popup/popup";

export function VerifiedUsersOnly(props: {
  header: string;
  body: ReactNode;
  // Starts phone verification, the check that unlocks withdrawal.
  onVerify: () => void;
}): ReactNode {
  return (
    <>
      <p className={"large"}>{props.header}</p>
      <hr />
      <p className={"flex col gap12"}>{props.body}</p>
      <hr />
      <div className={"flex justify-between"}>
        <Button
          text={"Cancel"}
          color={ButtonColors.SECONDARY}
          onClick={() => {
            closePopup();
          }}
        />
        <Button text={"Verify"} onClick={props.onVerify} />
      </div>
    </>
  );
}
