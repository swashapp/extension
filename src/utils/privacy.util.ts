import { JSONPath } from "jsonpath-plus";
import JsonPointer from "jsonpointer";

import { ObjectType } from "@/enums/object.enum";
import { HashAlgorithm } from "@/enums/security.enum";
import { Any } from "@/types/any.type";
import { CollectedMessage, Message } from "@/types/message.type";
import { MaskStorage } from "@/types/storage/privacy.type";

import { uuid } from "./id.util";
import { hash } from "./security.util";

export function enforcePolicy(message: Message, masks: MaskStorage[]): Message {
  const data = message.data.out;
  const schems = message.data.schems;

  for (const schem of schems) {
    const jPointers = JSONPath({
      path: schem.jpath,
      resultType: "pointer",
      json: message.data.out,
      eval: false,
    }) as string[] | undefined;

    if (jPointers && jPointers.length > 0) {
      for (const jp of jPointers) {
        let value = JsonPointer.get(message.data.out, jp);
        value = anonymiseObject(value, schem.type, message, masks);
        JsonPointer.set(data, jp, value);
      }
    }
  }

  message.data = data;
  return message;
}

export function anonymiseIdentity(id: string, message: CollectedMessage) {
  const basicIdentity = hash(HashAlgorithm.SHA256, id);

  switch (message.header.anonymityLevel) {
    case 0:
      return basicIdentity;
    case 1:
      return hash(
        HashAlgorithm.SHA256,
        `${basicIdentity}${hash(
          HashAlgorithm.SHA256,
          `${id}${message.header.category}`,
        )}`,
      );
    case 2:
      return hash(
        HashAlgorithm.SHA256,
        `${basicIdentity}${hash(
          HashAlgorithm.SHA256,
          `${id}${message.header.module}`,
        )}`,
      );
    case 3:
      return hash(HashAlgorithm.SHA256, `${basicIdentity}${message.header.id}`);
    default:
      return hash(HashAlgorithm.SHA256, `${basicIdentity}${message.header.id}`);
  }
}

function anonymiseObject(
  object: Any,
  objectType: ObjectType,
  message: Message,
  masks: MaskStorage[],
) {
  if (!object) return object;
  switch (objectType) {
    case ObjectType.UserInfo:
      return anonymiseUserInfo(object, message);
    case ObjectType.UserAttr:
      return anonymiseUserAttr(object, message);
    case ObjectType.TimeString:
      return anonymiseTimeString(object, message);
    case ObjectType.URL:
      return anonymiseUrl(object, message, masks);
    case ObjectType.Time:
      return anonymiseTime(object, message);
    case ObjectType.Text:
      return anonymiseText(object, message, masks);
    case ObjectType.ID:
      return anonymiseUserId(object, message);
    default:
      return object;
  }
}

// Hides each hidden word in the decoded path segments and query values.
function maskUrl(urlObj: URL, masks: MaskStorage[]) {
  const hide = (text: string) =>
    maskText(text, masks, (mask) => "*".repeat(mask.length));
  const path = urlObj.pathname.split("/").map((segment) => {
    try {
      const decoded = decodeURIComponent(segment);
      const masked = hide(decoded);
      return masked === decoded ? segment : encodeURIComponent(masked);
    } catch {
      return hide(segment);
    }
  });
  if (path.join("/") !== urlObj.pathname) urlObj.pathname = path.join("/");
  const params = [...urlObj.searchParams];
  const masked = params.map(([key, value]) => [key, hide(value)]);
  if (masked.some(([, value], i) => value !== params[i][1]))
    urlObj.search = new URLSearchParams(masked).toString();
}

function anonymiseUrl(url: string, message: Message, masks: MaskStorage[]) {
  const urlObj = new URL(url);
  maskUrl(urlObj, masks);
  let path = [];
  switch (message.header.privacyLevel) {
    case 0:
      return urlObj.href;
    case 1:
      urlObj.search = new URLSearchParams(
        [...urlObj.searchParams.keys()].map((key) => [key, ""]),
      ).toString();
      return urlObj.href;
    case 2:
      path = urlObj.pathname.split("/");
      for (const item in path) {
        if (path[item]) {
          path[item] = hash(HashAlgorithm.SHA256, path[item]).substring(
            0,
            path[item].length,
          );
        }
      }
      return urlObj.origin + path.join("/");
    case 3:
      return urlObj.origin;
    default:
      return urlObj.origin;
  }
}

function anonymiseTime(time: number, message: Message) {
  const date = new Date();
  date.setTime(time);
  switch (message.header.privacyLevel) {
    case 0:
      return date.getTime();
    case 1:
      date.setHours(0, 0, 0, 0);
      return date.getTime();
    case 2:
      return new Date(date.getFullYear(), date.getMonth(), 1).getTime();
    case 3:
      return new Date(date.getFullYear(), 0, 1).getTime();
    default:
      return date.getTime();
  }
}

function escapeRegExp(text: string) {
  return text.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&");
}

// A hidden word matched as a whole word in any language; `\b` only knows ASCII.
function maskPattern(mask: string) {
  return new RegExp(
    `(?<![\\p{L}\\p{N}_])${escapeRegExp(mask)}(?![\\p{L}\\p{N}_])`,
    "giu",
  );
}

function maskText(
  text: string,
  masks: MaskStorage[],
  replacement: (mask: string) => string,
) {
  return masks
    .filter(Boolean)
    .reduce(
      (result, mask) => result.replace(maskPattern(mask), replacement(mask)),
      text,
    );
}

function anonymiseText(text: string, message: Message, masks: MaskStorage[]) {
  let retText = JSON.stringify(text);
  switch (message.header.privacyLevel) {
    case 0:
      retText = maskText(retText, masks, (mask) => "*".repeat(mask.length));
      break;
    case 1:
    case 2:
      retText = maskText(retText, masks, () => "");
      break;
    case 3:
      if (masks.filter(Boolean).some((mask) => maskPattern(mask).test(retText)))
        retText = '""';
      break;
    default:
      return "";
  }
  return JSON.parse(retText);
}

function anonymiseUserInfo(user: Any, message: Message) {
  let retUserInfo = user;

  switch (message.header.privacyLevel) {
    case 0:
      return retUserInfo;
    case 1:
      retUserInfo = hash(HashAlgorithm.SHA256, user);
      return retUserInfo;
    case 2:
      retUserInfo = hash(HashAlgorithm.SHA256, user + uuid());
      return retUserInfo;
    case 3:
      return "";
    default:
      return "";
  }
}

function anonymiseUserId(id: string, message: Message) {
  let retId = id;

  switch (message.header.privacyLevel) {
    case 0:
      return retId;
    case 1:
      retId = hash(HashAlgorithm.SHA256, id);
      return retId;
    case 2:
      retId = hash(HashAlgorithm.SHA256, id + uuid());
      return retId;
    case 3:
      return "";
    default:
      return "";
  }
}

function anonymiseUserAttr(userAttr: Any, message: Message) {
  let retAttr = userAttr;

  switch (message.header.privacyLevel) {
    case 0:
      return retAttr;
    case 1:
      retAttr = hash(HashAlgorithm.SHA256, userAttr);
      return retAttr;
    case 2:
      retAttr = hash(HashAlgorithm.SHA256, userAttr + uuid());
      return retAttr;
    case 3:
      return "";
    default:
      return "";
  }
}

function anonymiseTimeString(timeStr: string, message: Message) {
  const date = new Date(timeStr);
  const newTime = anonymiseTime(date.getTime(), message);
  date.setTime(newTime);
  return date.toString();
}
