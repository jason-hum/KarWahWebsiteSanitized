import { alpha } from "@mui/material/styles";
import type { Theme, SxProps } from "@mui/material/styles";

export const navRadius = 10;
export const controlHeight = 40;

export const cartBadgeSx = (theme: Theme) => ({
  "& .MuiBadge-badge": {
    minWidth: 18,
    height: 18,
    padding: 0,
    fontSize: "0.7rem",
    fontWeight: 700,
    lineHeight: 1,
    borderRadius: "50%",
    color: "#fff",
    backgroundColor: theme.palette.primary.main,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transform: "translate(70%, -45%)",
    animation: "cart-pop 220ms ease-out",
  },
  "@keyframes cart-pop": {
    "0%": { transform: "translate(70%, -45%) scale(1)" },
    "55%": { transform: "translate(70%, -45%) scale(1.12)" },
    "100%": { transform: "translate(70%, -45%) scale(1)" },
  },
});

export const appBarSxTop = (theme: Theme) => ({
  borderRadius: 0,
  backgroundColor: "transparent",
  boxShadow: "none",
  borderBottom: "1px solid transparent",
  transition: "background-color 200ms ease, border-color 200ms ease",
  willChange: "background-color",
  color: theme.palette.primary.contrastText,
});

export const appBarSxScrolled = (theme: Theme) => ({
  borderRadius: 0,
  backgroundColor: alpha(theme.palette.background.paper, 0.99),
  boxShadow: "none",
  borderBottom: `1px solid ${alpha(theme.palette.divider, 0.45)}`,
  transition: "background-color 200ms ease, border-color 200ms ease",
  willChange: "background-color",
});

export const topbarToolbarSx: SxProps<Theme> = {
  justifyContent: "space-between",
  gap: 2,
  minHeight: 64,
};

export const desktopLeftClusterSx: SxProps<Theme> = {
  display: { xs: "none", md: "flex" },
  alignItems: "center",
  gap: 2,
  minWidth: 0,
  flexShrink: 0,
};

export const desktopNavClusterSx: SxProps<Theme> = {
  display: { xs: "none", md: "flex" },
  alignItems: "center",
  gap: 1,
};

export const desktopSearchFormSx: SxProps<Theme> = {
  flexGrow: 1,
  display: { xs: "none", md: "flex" },
  maxWidth: 720,
};

export const desktopActionsSx: SxProps<Theme> = {
  display: { xs: "none", md: "flex" },
  alignItems: "center",
  gap: 1,
};

export const logoLinkSx: SxProps<Theme> = {
  display: "flex",
  alignItems: "center",
  cursor: "pointer",
  transition: "transform 160ms ease, filter 160ms ease, opacity 160ms ease",
  "&:hover": {
    transform: "scale(1.01)",
    filter: "drop-shadow(0 2px 6px rgba(0, 0, 0, 0.12))",
    opacity: 0.95,
  },
};

export const languageButtonSx = (isScrolled: boolean, compact: boolean) => {
  return (theme: Theme) => ({
    textTransform: "none",
    fontWeight: 600,
    minWidth: compact ? 0 : 72,
    gap: 0.5,
    height: compact ? 32 : controlHeight,
    borderRadius: navRadius,
    color: isScrolled ? theme.palette.primary.main : theme.palette.common.white,
    "&:hover": {
      backgroundColor: isScrolled
        ? alpha(theme.palette.primary.main, 0.08)
        : alpha(theme.palette.common.white, 0.16),
    },
  });
};

export const languageMenuItemSx = (selected: boolean) => {
  return (theme: Theme) => ({
    fontWeight: selected ? 700 : 500,
    color: selected ? theme.palette.primary.main : "inherit",
    minWidth: 120,
  });
};

export const loginButtonSx = (isScrolled: boolean) => {
  return (theme: Theme) => ({
    textTransform: "none",
    fontWeight: 600,
    borderRadius: navRadius,
    height: controlHeight,
    px: 2,
    boxShadow: "none",
    backgroundColor: isScrolled
      ? theme.palette.primary.main
      : alpha(theme.palette.common.white, 0.2),
    color: theme.palette.common.white,
    "&:hover": {
      boxShadow: "none",
      backgroundColor: isScrolled
        ? alpha(theme.palette.primary.main, 0.9)
        : alpha(theme.palette.common.white, 0.28),
    },
  });
};

export const cartButtonSx = (isScrolled: boolean) => {
  return (theme: Theme) => ({
    textTransform: "none",
    borderRadius: navRadius,
    px: 1.5,
    height: controlHeight,
    fontWeight: 600,
    color: isScrolled ? theme.palette.text.primary : theme.palette.common.white,
    backgroundColor: "transparent",
    "&:hover": {
      backgroundColor: isScrolled
        ? alpha(theme.palette.primary.main, 0.08)
        : alpha(theme.palette.common.white, 0.16),
    },
  });
};

export const navButtonSx = (isScrolled: boolean, active: boolean) => {
  return (theme: Theme) => ({
    borderRadius: navRadius,
    textTransform: "none",
    letterSpacing: "normal",
    fontWeight: active ? 600 : 500,
    fontSize: "0.95rem",
    height: controlHeight,
    px: 1.75,
    color: isScrolled ? theme.palette.primary.main : theme.palette.common.white,
    backgroundColor: active
      ? isScrolled
        ? alpha(theme.palette.primary.main, 0.06)
        : alpha(theme.palette.common.white, 0.14)
      : "transparent",
    "&:hover": {
      backgroundColor: isScrolled
        ? alpha(theme.palette.primary.main, 0.1)
        : alpha(theme.palette.common.white, 0.18),
    },
  });
};

export const searchFieldSx = (isScrolled: boolean) => {
  return (theme: Theme) => {
    const offWhite = alpha(theme.palette.common.white, 0.9);
    const baseText = theme.palette.text.primary;

    return {
      "& .MuiOutlinedInput-root": {
        borderRadius: 999,
        height: controlHeight,
        paddingLeft: 0.3,
        color: isScrolled ? baseText : offWhite,
        backgroundColor: isScrolled
          ? alpha(theme.palette.text.primary, 0.04)
          : alpha(theme.palette.common.white, 0.18),
        transition:
          "border-color 180ms ease, box-shadow 180ms ease, background-color 180ms ease",
        "& .MuiInputAdornment-positionStart": {
          marginLeft: 0,
          marginRight: 0,
        },
        "& .MuiOutlinedInput-input": {
          paddingLeft: 1,
        },

        "& fieldset": {
          borderColor: "transparent",
        },

        "&:hover fieldset": {
          borderColor: isScrolled
            ? alpha(theme.palette.text.primary, 0.08)
            : alpha(theme.palette.common.white, 0.35),
        },

        "&.Mui-focused": {
          backgroundColor: isScrolled
            ? alpha(theme.palette.primary.main, 0.06)
            : alpha(theme.palette.common.white, 0.22),
          boxShadow: isScrolled
            ? `0 0 0 2px ${alpha(theme.palette.primary.main, 0.14)}`
            : `0 0 0 2px ${alpha(theme.palette.common.white, 0.45)}`,
          "& fieldset": {
            borderColor: isScrolled
              ? alpha(theme.palette.primary.main, 0.2)
              : alpha(theme.palette.common.white, 0.6),
          },
        },
      },

      "& input::placeholder": {
        color: isScrolled
          ? alpha(theme.palette.text.primary, 0.55)
          : alpha(theme.palette.common.white, 0.75),
        opacity: 1,
      },
    };
  };
};

export const searchIconSx = (isScrolled: boolean) => {
  return (theme: Theme) => ({
    color: isScrolled
      ? theme.palette.text.primary
      : alpha(theme.palette.common.white, 0.75),
  });
};

export const searchIconButtonSx = (isScrolled: boolean) => {
  return (theme: Theme) => ({
    color: isScrolled
      ? theme.palette.text.primary
      : alpha(theme.palette.common.white, 0.85),
    "&:hover": {
      backgroundColor: isScrolled
        ? alpha(theme.palette.primary.main, 0.08)
        : alpha(theme.palette.common.white, 0.2),
    },
  });
};

export const drawerBaseSx: SxProps<Theme> = { width: 260 };

export const drawerHeaderSx: SxProps<Theme> = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  px: 2,
  py: 1.5,
};

export const drawerListSx: SxProps<Theme> = { px: 1 };

export const drawerListItemSx = (selected: boolean) => {
  return (theme: Theme) => ({
    borderRadius: theme.shape.borderRadius,
    mb: 0.5,
    ...(selected && {
      "&.Mui-selected": {
        backgroundColor: alpha(theme.palette.primary.main, 0.08),
        "&:hover": {
          backgroundColor: alpha(theme.palette.primary.main, 0.12),
        },
      },
    }),
  });
};

export const drawerContactItemSx: SxProps<Theme> = (theme: Theme) => ({
  borderRadius: theme.shape.borderRadius,
  mb: 0.5,
});

export const drawerLanguageRowSx: SxProps<Theme> = {
  p: 2,
  display: "flex",
  alignItems: "center",
  gap: 1,
};
