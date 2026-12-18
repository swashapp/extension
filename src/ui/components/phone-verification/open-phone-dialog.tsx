import { ComponentProps } from "react";

import { openDialog } from "@/ui/components/dialog/dialog";
import type { PhoneDialog } from "@/ui/components/phone-verification/phone-verification";

// The phone dialog brings the country library and its flag sheet, so it
// loads when it opens, not with Wallet or Settings (ADR 0036).
export async function openPhoneDialog(
  props: ComponentProps<typeof PhoneDialog>,
): Promise<void> {
  const { PhoneDialog, PHONE_DIALOG_TITLE } = await import(
    "@/ui/components/phone-verification/phone-verification"
  );
  openDialog(<PhoneDialog {...props} />, PHONE_DIALOG_TITLE);
}
