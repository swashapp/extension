import clsx from "clsx";
import {
  KeyboardEvent,
  ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { SelectItem } from "@/types/ui.type";
import { Label } from "@/ui/components/label/label";
import ArrowIcon from "~/images/icons/arrow-1.svg?react";

import fieldStyles from "./input-base.module.css";
import styles from "./select.module.css";

// Space between the field and its list, and between the list and the window.
const GAP = 8;
const MARGIN = 16;

// A button with a list of options: a native <select> cannot show the icons
// and captions. The focus stays on the button, and `aria-activedescendant`
// names the current option.
export function Select({
  label,
  value: initialValue,
  items,
  captions,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  items: SelectItem[];
  captions?: ReactNode[];
  onChange?: (value: string) => void;
  disabled?: boolean;
}): ReactNode {
  const id = useId();
  const [value, setValue] = useState(initialValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const selected = items.find((item) => item.value === value);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  // The list opens in the top layer, so a dialog or card never cuts it off,
  // on the side of the field with more room, and follows the field when the
  // page scrolls.
  useLayoutEffect(() => {
    const menu = list.current;
    if (!open || !menu) return;
    menu.popover = "manual";
    menu.showPopover?.();
    const place = (event?: Event) => {
      if (!button.current || event?.target === menu) return;
      const field = button.current.getBoundingClientRect();
      menu.style.minWidth = `${field.width}px`;
      const below = window.innerHeight - field.bottom - GAP - MARGIN;
      const above = field.top - GAP - MARGIN;
      // `scrollHeight` is the full height, whatever limit was set before.
      const up = menu.scrollHeight > below && above > below;
      menu.style.maxHeight = `${up ? above : below}px`;
      menu.style.top = up
        ? `${field.top - GAP - menu.offsetHeight}px`
        : `${field.bottom + GAP}px`;
      const right = window.innerWidth - menu.offsetWidth - MARGIN;
      menu.style.left = `${Math.max(MARGIN, Math.min(field.left, right))}px`;
    };
    place();
    document.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      document.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open]);

  useLayoutEffect(() => {
    const menu = list.current;
    const option = menu?.children[active] as HTMLElement | undefined;
    if (!open || !menu || !option) return;
    const bottom = option.offsetTop + option.offsetHeight;
    if (option.offsetTop < menu.scrollTop) menu.scrollTop = option.offsetTop;
    else if (bottom > menu.scrollTop + menu.clientHeight)
      menu.scrollTop = bottom - menu.clientHeight;
  }, [open, active]);

  const show = () => {
    // Safari does not focus a clicked button; losing the focus closes the list.
    button.current?.focus();
    setActive(
      Math.max(
        0,
        items.findIndex((item) => item.value === value),
      ),
    );
    setOpen(true);
  };

  const choose = (item?: SelectItem) => {
    setOpen(false);
    if (!item || item.value === value) return;
    setValue(item.value);
    if (onChange) onChange(item.value);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const { key } = event;
    if (!open) {
      if (key !== "ArrowDown" && key !== "ArrowUp") return;
      event.preventDefault();
      show();
      return;
    }
    const last = items.length - 1;
    if (key === "ArrowDown") setActive(Math.min(last, active + 1));
    else if (key === "ArrowUp") setActive(Math.max(0, active - 1));
    else if (key === "Home") setActive(0);
    else if (key === "End") setActive(last);
    else if (key === "Escape") {
      // Only the list closes, not a dialog around it.
      event.stopPropagation();
      setOpen(false);
    } else if (key.length === 1 && key !== " " && !event.ctrlKey) {
      const { text, at } = typed.current;
      const now = Date.now();
      const next = (now - at < 500 ? text : "") + key.toLowerCase();
      typed.current = { text: next, at: now };
      const match = items.findIndex((item) =>
        item.display.toLowerCase().startsWith(next),
      );
      if (match >= 0) setActive(match);
    } else return;
    event.preventDefault();
  };

  return (
    <Label id={id} text={label}>
      <button
        ref={button}
        type={"button"}
        role={"combobox"}
        id={id}
        className={clsx("field-box", fieldStyles.box, styles.field)}
        aria-haspopup={"listbox"}
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        aria-labelledby={`${id}-label ${id}`}
        disabled={disabled}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        // Enter and Space also click a button; those have no click count.
        onClick={(event) => {
          if (!open) show();
          else if (event.detail === 0) choose(items[active]);
          else setOpen(false);
        }}
      >
        <span className={"flex align-center gap8"}>
          {selected?.icon ? (
            <img width={20} height={20} src={selected.icon} alt={""} />
          ) : null}
          <span className={styles.value}>{selected?.display}</span>
        </span>
        <ArrowIcon
          className={clsx("absolute", styles.icon, { [styles.revert]: open })}
          aria-hidden={true}
        />
      </button>
      {open ? (
        <ul
          ref={list}
          role={"listbox"}
          id={`${id}-list`}
          className={styles.menu}
          aria-labelledby={`${id}-label`}
          // Keeps the focus on the button.
          onMouseDown={(event) => event.preventDefault()}
        >
          {items.map((item, index) => (
            <li
              key={item.value}
              role={"option"}
              id={`${id}-${index}`}
              className={clsx("flex col", styles.menuItem, {
                [styles.active]: index === active,
              })}
              aria-selected={item.value === value}
              onMouseMove={() => setActive(index)}
              onClick={() => choose(item)}
            >
              <div className={"flex align-center gap8"}>
                {item.icon ? (
                  <img width={20} height={20} src={item.icon} alt={""} />
                ) : null}
                <div className={styles.item}>{item.display}</div>
              </div>
              {captions && captions[index] ? captions[index] : null}
            </li>
          ))}
        </ul>
      ) : null}
    </Label>
  );
}
