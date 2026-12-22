import { ReactNode } from "react";

import { Spinner } from "./spinner";

export function WaitingProgressBar({
  showText = true,
}: {
  showText?: boolean;
}): ReactNode {
  return (
    <div className="relative round flex col gap12 text-center">
      <div className="flex center" style={{ color: "var(--color-green)" }}>
        <Spinner size={50} />
      </div>
      {showText && <p>Waiting...</p>}
    </div>
  );
}
