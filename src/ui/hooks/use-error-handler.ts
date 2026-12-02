import { useCallback, useState } from "react";

import { SystemMessage } from "@/enums/message.enum";
import { Any } from "@/types/any.type";
import {
  connectionProblemOf,
  reportConnectionProblem,
} from "@/ui/components/connection-notice/connection-notice";
import { toastMessage } from "@/ui/components/toast/toast-message";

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

        // A connection problem raises the dashboard's notice instead of one
        // toast per failed request.
        const problem = connectionProblemOf(err);
        if (!problem || !reportConnectionProblem(problem))
          toastMessage("error", message);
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
