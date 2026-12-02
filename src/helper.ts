import { runtime } from "webextension-polyfill";

import { Any } from "./types/any.type";
import { HelperMessage, Helpers } from "./types/app.type";
import { noteRequest } from "./utils/connection.util";

export async function sendMessage<T>(message: HelperMessage): Promise<T> {
  return (await runtime.sendMessage(message)) as T;
}

export function helper<T extends keyof Helpers>(obj: T): Helpers[T] {
  return new Proxy({} as Helpers[T], {
    get: (_, func: never) => {
      return async (...params: Any[]) => {
        const message: HelperMessage = {
          obj,
          func,
          params,
        };
        // Every request feeds the dashboard's connection notice.
        try {
          const result = await sendMessage<Any>(message);
          noteRequest();
          return result;
        } catch (error) {
          noteRequest(error);
          throw error;
        }
      };
    },
  });
}
