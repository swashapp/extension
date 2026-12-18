import {
  ChangeEvent,
  ClipboardEvent,
  KeyboardEvent,
  ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

import styles from "./code-input.module.css";

const digitsOf = (text: string) => text.replace(/[^0-9]/g, "");

// A verification code in one box per digit (ADR 0035). Typing moves on,
// Backspace moves back, the arrow keys move between boxes, and a pasted or
// autofilled code fills the boxes from the one in focus.
export function CodeInput({
  id,
  labelledBy,
  length = 6,
  autoFocus = false,
  onChange,
}: {
  // The first box's id, for the visible label's `htmlFor`.
  id: string;
  labelledBy: string;
  length?: number;
  autoFocus?: boolean;
  // The digits so far; shorter than `length` while any box is empty.
  onChange: (code: string) => void;
}): ReactNode {
  const [digits, setDigits] = useState<string[]>(() => Array(length).fill(""));
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (autoFocus) boxes.current[0]?.focus();
  }, [autoFocus]);

  const focus = (index: number) => {
    const box = boxes.current[Math.max(0, Math.min(length - 1, index))];
    box?.focus();
    box?.select();
  };

  // Writes `text` from box `start` onwards and moves to the box after it.
  const fill = (start: number, text: string) => {
    const next = [...digits];
    const added = digitsOf(text)
      .slice(0, length - start)
      .split("");
    added.forEach((digit, offset) => (next[start + offset] = digit));
    setDigits(next);
    onChange(next.join(""));
    if (added.length) focus(start + added.length);
  };

  const clear = (index: number) => {
    const next = [...digits];
    next[index] = "";
    setDigits(next);
    onChange(next.join(""));
  };

  const onInput = (index: number) => (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.currentTarget.value;
    const typed = digitsOf(value);
    // A whole code from autofill or a paste that skipped onPaste fills
    // every box; otherwise keep the newest digit typed into this box. Other
    // characters are ignored.
    if (typed.length >= length) fill(0, typed);
    else if (typed) fill(index, typed.slice(-1));
    else if (!value) clear(index);
  };

  const onPaste = (index: number) => (event: ClipboardEvent) => {
    event.preventDefault();
    const text = digitsOf(event.clipboardData.getData("text"));
    fill(text.length >= length ? 0 : index, text);
  };

  const onKeyDown = (index: number) => (event: KeyboardEvent) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      clear(index - 1);
      focus(index - 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focus(index - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      focus(index + 1);
    }
  };

  return (
    <div role={"group"} aria-labelledby={labelledBy} className={styles.boxes}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            boxes.current[index] = element;
          }}
          id={index === 0 ? id : undefined}
          className={styles.box}
          type={"text"}
          inputMode={"numeric"}
          pattern={"[0-9]*"}
          autoComplete={index === 0 ? "one-time-code" : "off"}
          aria-label={`Digit ${index + 1} of ${length}`}
          value={digit}
          onChange={onInput(index)}
          onPaste={onPaste(index)}
          onKeyDown={onKeyDown(index)}
          onFocus={(event) => event.currentTarget.select()}
        />
      ))}
    </div>
  );
}
