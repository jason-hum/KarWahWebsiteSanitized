"use client";

import { useEffect, useState } from "react";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import WindowIcon from "@mui/icons-material/Window";
import ViewStreamIcon from "@mui/icons-material/ViewStream";

export type ViewMode = "standard" | "compact";

interface ViewToggleProps {
  onChange: (mode: ViewMode) => void;
  defaultMode?: ViewMode;
}

// localStorage key for persisting view preference
const STORAGE_KEY = "catalog-view-mode";

export default function ViewToggle({ onChange, defaultMode = "standard" }: ViewToggleProps) {
  const [mode, setMode] = useState<ViewMode>(defaultMode);

  // Load persisted preference on mount (client-side only)
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "standard" || stored === "compact") {
      setMode(stored);
      onChange(stored);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  const handleChange = (_: React.MouseEvent<HTMLElement>, newMode: ViewMode | null) => {
    if (newMode !== null) {
      setMode(newMode);
      onChange(newMode);
      // Persist to localStorage
      localStorage.setItem(STORAGE_KEY, newMode);
    }
  };

  return (
    <ToggleButtonGroup
      value={mode}
      exclusive
      onChange={handleChange}
      size="small"
      aria-label="view mode toggle"
      sx={{
        // Hide on mobile (below md breakpoint = 900px)
        display: { xs: "none", md: "flex" },
      }}
    >
      <ToggleButton value="standard" aria-label="standard view">
        <WindowIcon fontSize="small" />
      </ToggleButton>
      <ToggleButton value="compact" aria-label="compact view">
        <ViewStreamIcon fontSize="small" />
      </ToggleButton>
    </ToggleButtonGroup>
  );
}

