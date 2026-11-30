import { ReactNode, useState } from "react";

import { Button } from "@/ui/components/button/button";
import { DialogBody, DialogFooter } from "@/ui/components/dialog/dialog";
import { Input } from "@/ui/components/input/input";
import { isValidURL } from "@/utils/validator.util";

export const ADD_SITE_TITLE = "dlg-add-site-title";

export function AddSite({
  id,
  onAdd,
}: {
  id: number;
  onAdd: (id: number, title: string, url: string) => void;
}): ReactNode {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("https://");

  return (
    <DialogBody>
      <h2 id={ADD_SITE_TITLE} className={"card-title"}>
        Add a shortcut
      </h2>
      <Input
        label={"Name"}
        name={"title"}
        value={title}
        autoComplete={"off"}
        placeholder={"For example, Wikipedia"}
        onChange={(event) => setTitle(event.target.value)}
      />
      <Input
        label={"Address"}
        name={"url"}
        value={url}
        autoComplete={"off"}
        placeholder={"https://"}
        onChange={(event) => setUrl(event.target.value)}
      />
      <DialogFooter>
        <Button
          text={"Add"}
          disabled={!isValidURL(url) || !title.trim()}
          onClick={() => {
            onAdd(id, title.trim(), url);
          }}
        />
      </DialogFooter>
    </DialogBody>
  );
}
