import { ReactNode } from "react";

// Stands in for the human check, whose frame loads from swashapp.io.
export function Recaptcha({
  onBack,
  onDataReceived,
}: {
  className?: string;
  onBack: () => void;
  onDataReceived: (data: {
    token: string;
    referral: string;
    device: string;
  }) => void;
}): ReactNode {
  return (
    <div>
      <button
        type={"button"}
        onClick={() =>
          onDataReceived({
            token: "synthetic-token",
            referral: "",
            device: "",
          })
        }
      >
        Complete human check
      </button>
      <button type={"button"} onClick={onBack}>
        Back
      </button>
    </div>
  );
}
