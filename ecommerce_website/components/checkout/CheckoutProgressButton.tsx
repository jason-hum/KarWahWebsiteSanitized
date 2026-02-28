"use client";

import { useRef, useState } from "react";
import { useTheme } from "@mui/material/styles";

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

type CheckoutProgressButtonProps = {
  label?: string;
  onSubmit?: () => Promise<void>;
  variant?: "text" | "contained";
  fullWidth?: boolean;
};

export function CheckoutProgressButton({
  label = "Place order",
  onSubmit,
  variant = "text",
  fullWidth = false,
}: CheckoutProgressButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [lockedSize, setLockedSize] = useState<{ w: number; h: number }>();
  const [labelHidden, setLabelHidden] = useState(false);
  const [progress, setProgress] = useState(0);
  const [darkened, setDarkened] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const theme = useTheme();

  const lockSize = () => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    setLockedSize({ w: rect.width, h: rect.height });
  };

  const reset = () => {
    setSubmitting(false);
    setLabelHidden(false);
    setDarkened(false);
    setProgress(0);
    setLockedSize(undefined);
  };

  const handleClick = async () => {
    if (submitting) return;
    setSubmitting(true);
    lockSize();
    setDarkened(true);
    setLabelHidden(true);
    setProgress(0);
    requestAnimationFrame(() => setProgress(0.9)); // pause near 90% until resolved

    const run = onSubmit ?? (async () => wait(650));

    try {
      await run();
      setProgress(1);
      window.setTimeout(reset, 220);
    } catch (err) {
      reset();
      // surface error upstream without crashing UI
      console.error(err);
    }
  };

  const variantStyle =
    variant === "contained"
      ? {
          backgroundColor: theme.palette.primary.main,
          color: theme.palette.primary.contrastText,
          padding: "0.85rem 1.6rem",
          borderRadius: 999,
          fontWeight: 600,
          textTransform: "none",
          letterSpacing: 0.3,
          boxShadow: theme.shadows[2],
        }
      : {
          color: theme.palette.primary.main,
          padding: "0.55rem 1.1rem",
          borderRadius: 999,
          textTransform: "none",
          fontWeight: 600,
        };

  const buttonStyle = {
    ...variantStyle,
    ...(fullWidth ? { width: "100%" } : {}),
  };

  const style = lockedSize
    ? { ...buttonStyle, width: lockedSize.w, height: lockedSize.h }
    : buttonStyle;

  return (
    <button
      ref={btnRef}
      className="btn-shell"
      data-darkened={darkened}
      style={style}
      onClick={handleClick}
      aria-live="polite"
    >
      <span className={`btn-label ${labelHidden ? "hidden" : ""}`}>{label}</span>
      {submitting && (
        <span className="btn-progress">
          <span
            className="btn-progress-bar"
            style={{ transform: `scaleX(${progress})` }}
          />
        </span>
      )}
    </button>
  );
}
