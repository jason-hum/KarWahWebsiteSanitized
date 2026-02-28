"use client";

import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
import BookmarkIcon from "@mui/icons-material/Bookmark";
import type { MouseEvent } from "react";

interface SavedButtonProps {
  isSaved?: boolean;
  isSaving?: boolean;
  disabled?: boolean;
  title?: string;
  savedTitle?: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
}

export default function SavedButton({
  isSaved = false,
  isSaving = false,
  disabled = false,
  onClick,
  title = "Save",
  savedTitle = "Saved",
}: SavedButtonProps) {
  const Icon = isSaved ? BookmarkIcon : BookmarkBorderIcon;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onClick?.(event);
  };

  return (
    <Tooltip title={isSaved ? savedTitle : title} arrow disableInteractive>
      <span>
        <IconButton
          size="small"
          color="primary"
          onClick={handleClick}
          disabled={disabled || isSaving}
          aria-pressed={isSaved}
          aria-label={isSaved ? savedTitle : title}
          sx={{ p: 0 }}
        >
          <Icon fontSize="small" />
        </IconButton>
      </span>
    </Tooltip>
  );
}

