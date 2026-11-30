import { InputProps } from "@mui/material";
import clsx from "clsx";
import { KeyboardEvent, ReactNode, useCallback, useId } from "react";

import { Label } from "@/ui/components/label/label";

import { InputBase } from "./input-base";
import styles from "./numeric-input.module.css";

export function NumericInput({
  label,
  setValue,
  unit,
  stepper,
  onMax,
  maxDisabled,
  ...inputProps
}: InputProps & {
  label: string;
  setValue: (value: number) => void;
  unit?: string;
  errorMessage?: string;
  // Show minus and plus buttons beside the field. Without them the field
  // still takes ArrowUp and ArrowDown.
  stepper?: boolean;
  // With `stepper`, a Max button after the plus button (ADR 0010).
  onMax?: () => void;
  maxDisabled?: boolean;
}): ReactNode {
  const autoId = useId();
  const id = inputProps.id ?? autoId;
  const stepValue = inputProps.inputProps?.step
    ? parseFloat(inputProps.inputProps.step.toString())
    : 1;

  const truncateTo4Decimals = (num: number): number =>
    parseFloat(num.toFixed(4));

  const formatNumber = (num: number): string =>
    parseFloat(num.toFixed(4)).toString();

  const parseValue = (val: string): number => {
    const numericString = unit
      ? val.replace(` ${unit}`, "").trim()
      : val.trim();
    const parsed = parseFloat(numericString);
    return isNaN(parsed) ? 0 : parsed;
  };

  const increase = useCallback(() => {
    const _value = parseFloat(inputProps.value as string);
    const newValue =
      _value < Number.MAX_SAFE_INTEGER ? _value + stepValue : _value;
    setValue(truncateTo4Decimals(newValue));
  }, [inputProps.value, setValue, stepValue]);

  const decrease = useCallback(() => {
    const _value = parseFloat(inputProps.value as string);
    const newValue = _value > 0 ? Math.max(0, _value - stepValue) : _value;
    setValue(truncateTo4Decimals(newValue));
  }, [inputProps.value, setValue, stepValue]);

  const field = (
    <InputBase
      {...inputProps}
      value={`${formatNumber(parseFloat(inputProps.value as string))}${
        unit ? ` ${unit}` : ""
      }`}
      onChange={(e) => {
        const valueStr: string = e.target.value;
        const numericValue = parseValue(valueStr);
        setValue(truncateTo4Decimals(numericValue));
      }}
      onKeyDown={(e: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
        if (e.key === "Backspace") {
          e.preventDefault();
          const valueStr = (inputProps.value as number).toString();
          const currentStr =
            unit && valueStr.indexOf(unit) > 0
              ? valueStr.replace(` ${unit}`, "")
              : valueStr;
          const newStr = currentStr.slice(0, -1);
          const newVal = newStr === "" ? 0 : parseFloat(newStr);
          setValue(truncateTo4Decimals(newVal));
        } else if (e.key === "ArrowUp") increase();
        else if (e.key === "ArrowDown") decrease();
      }}
      className={"input"}
      id={id}
      endAdornment={inputProps.endAdornment}
    />
  );

  return (
    <Label id={id} text={label}>
      {stepper ? (
        <div className={clsx(styles.stepper, { [styles.wide]: !!onMax })}>
          <button
            type={"button"}
            className={styles.step}
            aria-label={`Less ${label.toLowerCase()}`}
            aria-controls={id}
            onClick={decrease}
          >
            −
          </button>
          {field}
          <button
            type={"button"}
            className={styles.step}
            aria-label={`More ${label.toLowerCase()}`}
            aria-controls={id}
            onClick={increase}
          >
            +
          </button>
          {onMax ? (
            <button
              type={"button"}
              className={clsx(styles.step, styles.max)}
              aria-controls={id}
              disabled={maxDisabled}
              onClick={onMax}
            >
              Max
            </button>
          ) : null}
        </div>
      ) : (
        field
      )}
    </Label>
  );
}
