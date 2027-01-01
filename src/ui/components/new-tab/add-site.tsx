import { FormEvent, ReactNode, useEffect, useState } from "react";

import { Button } from "@/ui/components/button/button";
import { DialogBody, DialogFooter } from "@/ui/components/dialog/dialog";
import { Input } from "@/ui/components/input/input";
import { SiteIcon } from "@/ui/components/new-tab/site-icon";
import { isValidURL } from "@/utils/validator.util";
import PlusIcon from "~/images/icons/plus.svg?react";

import styles from "./add-site.module.css";

export const ADD_SITE_TITLE = "dlg-add-site-title";

// "wikipedia.org" and "https://wikipedia.org" both work.
function withScheme(address: string): string {
  const value = address.trim();
  if (!value || /^[a-z][a-z\d+.-]*:\/\//i.test(value)) return value;
  return `https://${value}`;
}

// A name from the address: "en.wikipedia.org" gives "Wikipedia".
function nameFrom(url: string): string {
  try {
    const parts = new URL(url).hostname.replace(/^www\./, "").split(".");
    const main = parts.length > 2 ? parts[parts.length - 2] : parts[0];
    return main ? main[0].toUpperCase() + main.slice(1) : "";
  } catch {
    return "";
  }
}

// Add a shortcut (ADR 0012): the tile previews the icon and name it will
// have in the dock while the address is typed.
export function AddSite({
  id,
  onAdd,
}: {
  id: number;
  onAdd: (id: number, title: string, url: string) => void;
}): ReactNode {
  const [address, setAddress] = useState("");
  const [title, setTitle] = useState("");
  const [named, setNamed] = useState(false);

  const url = withScheme(address);
  const valid = isValidURL(url);
  const name = named ? title : nameFrom(url);
  // Ask for the icon once typing pauses, not on every key.
  const [origin, setOrigin] = useState<string>("");
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        setOrigin(valid ? new URL(url).origin : "");
      } catch {
        setOrigin("");
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [url, valid]);
  const [failed, setFailed] = useState<string>("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (valid && name.trim()) onAdd(id, name.trim(), url);
  };

  return (
    <DialogBody>
      <form className={"flex col gap24"} onSubmit={submit}>
        <div className={styles.head}>
          <div className={styles.preview} aria-hidden={true}>
            <span className={styles.tile}>
              {origin && failed !== origin ? (
                <SiteIcon
                  key={origin}
                  src={`https://www.google.com/s2/favicons?sz=128&domain_url=${origin}`}
                  onError={() => setFailed(origin)}
                />
              ) : origin ? (
                <span className={styles.initial}>{name[0] || "?"}</span>
              ) : (
                <PlusIcon />
              )}
            </span>
            <span className={styles.label}>{name || "Shortcut"}</span>
          </div>
          <div className={"flex col gap8"}>
            <h2 id={ADD_SITE_TITLE} className={"card-title"}>
              Add a shortcut
            </h2>
            <p className={"small muted"}>
              It appears in the dock at the bottom of your new tab.
            </p>
          </div>
        </div>
        <div className={"flex col gap16 full-fields"}>
          <Input
            label={"Address"}
            name={"url"}
            value={address}
            autoComplete={"off"}
            autoFocus
            placeholder={"wikipedia.org"}
            onChange={(event) => setAddress(event.target.value)}
          />
          <Input
            label={"Name"}
            name={"title"}
            value={name}
            autoComplete={"off"}
            placeholder={"For example, Wikipedia"}
            onChange={(event) => {
              setNamed(true);
              setTitle(event.target.value);
            }}
          />
        </div>
        <DialogFooter>
          <Button
            text={"Add shortcut"}
            disabled={!valid || !name.trim()}
            type={"submit"}
          />
        </DialogFooter>
      </form>
    </DialogBody>
  );
}
