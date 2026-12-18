import { BaseError } from "@/base-error";
import { ResponseStatus } from "@/enums/api.enum";
import { SystemMessage } from "@/enums/message.enum";
import {
  BaseErrorResponseDto,
  BaseSuccessfulResponseDto,
} from "@/types/api/response.type";
import { Logger } from "@/utils/log.util";

export async function swashResponseTransformer<T>(
  response: Response,
): Promise<T> {
  const body = (await response.json()) as
    | BaseSuccessfulResponseDto<T>
    | BaseErrorResponseDto;

  if (body.status === ResponseStatus.SUCCESS) return body.data as T;
  if (body.status === ResponseStatus.ERROR) {
    Logger.error("Server response is error:", body);

    let message = body.message;
    if (body.reasons && body.reasons.length > 0)
      message += `\n${body.reasons[0]}`;
    throw new BaseError(message);
  }

  throw new BaseError(SystemMessage.UNSUPPORTED_RESPONSE_TYPE);
}

// Turns a typed site ("example.com") into a full URL for the site lists.
export function siteUrlTransformer(url: string): string {
  try {
    return new URL(
      /^https?:\/\//i.test(url) ? url : `https://${url}`,
    ).toString();
  } catch (error) {
    return url;
  }
}

// Turns a stored match pattern ("*://example.com/*") into a site URL.
export function matchPatternToSiteUrl(pattern: string): string {
  return siteUrlTransformer(pattern.replace("*://", "").replace("/*", ""));
}
