import { useCallback, useState } from "react";

import { SystemMessage } from "@/enums/message.enum";
import { Any } from "@/types/any.type";
import { reportBan } from "@/ui/components/banned-notice/banned-notice";
import { toastMessage } from "@/ui/components/toast/toast-message";
import { banKindOf } from "@/utils/ban.util";
import {
  connectionNoticeShown,
  connectionProblemOf,
} from "@/utils/connection.util";

export function useErrorHandler() {
  const [error, setError] = useState<Error | null>(null);

  const safeRun = useCallback(
    async (
      func: () => Promise<Any>,
      on: {
        failure?: () => void | Promise<void>;
        finally?: () => void | Promise<void>;
      } = {},
    ) => {
      try {
        return await func();
      } catch (err: Any) {
        let message: string = SystemMessage.UNEXPECTED_THINGS_HAPPENED;
        if (err.message)
          message = (err.message as string)
            ?.replace("Uncaught Error: ", "")
            .replace(/^./, (c) => c.toUpperCase());

        // A ban raises the banned notice; a connection error is left out
        // while the connection notice explains it. Until five fail in a row
        // they show as toasts (connection.util.ts).
        const ban = banKindOf(err);
        const explained = ban
          ? reportBan(ban)
          : Boolean(connectionProblemOf(err)) && connectionNoticeShown();
        if (!explained) toastMessage("error", message);
        if (on.failure) await on.failure();
      } finally {
        if (on.finally) await on.finally();
      }
    },
    [],
  );

  const resetError = () => setError(null);

  return { error, safeRun, resetError };
}
