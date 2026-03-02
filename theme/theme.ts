import { createTheme, responsiveFontSizes } from '@mui/material/styles'

const brandNavy = '#11153c'

let theme = createTheme({
  palette: {
    mode: 'light',

    primary: {
      main: brandNavy,
      light: '#2a2f63',
      dark: '#0b0e2a',
      contrastText: '#ffffff',
    },

    secondary: {
      main: '#d97706',
      light: '#f59e0b',
      dark: '#b45309',
      contrastText: '#ffffff',
    },

    warning: { main: '#f97316' },
    success: { main: '#16a34a' },
    error: { main: '#dc2626' },
    info: { main: '#2563eb' },

    background: {
      default: '#fafbfc',
      paper: '#ffffff',
    },

    text: {
      primary: '#0f172a',
      secondary: '#64748b',
    },

    divider: '#e2e8f0',
  },

  shape: {
    borderRadius: 12,
  },

  typography: {
    fontFamily: [
      '"Inter Variable"',
      'Inter',
      '"Noto Sans SC"',
      'system-ui',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      'Arial',
      'sans-serif',
    ].join(','),

    // match shopify’s “medium but not bold” ladder
    fontWeightLight: 330,
    fontWeightRegular: 400,
    fontWeightMedium: 450,
    fontWeightBold: 600,

    // headings: keep sane sizes, but use shopify-ish weights/tracking
    h1: { fontWeight: 450, letterSpacing: '-0.02em' },
    h2: { fontWeight: 450, letterSpacing: '-0.02em' },
    h3: { fontWeight: 420, letterSpacing: '-0.015em' },
    h4: { fontWeight: 420, letterSpacing: '-0.01em' },

    // this is the main win: shopify-ish body base
    body1: {
      fontWeight: 420,
      lineHeight: 1.4,         // shopify body-base @ >=900px
      letterSpacing: '-0.006em',
    },

    // shopify-ish body-sm: a bit tighter, neutral tracking
    body2: {
      fontWeight: 420,
      lineHeight: 1.3,         // closer to their b4-ish ratios
      letterSpacing: '0',
    },

    button: {
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: '-0.005em',
      lineHeight: 1.25,
    },
  },

  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: {
          fontFamily: '"Inter Variable", Inter, Helvetica, Arial, sans-serif',
          fontVariationSettings: 'normal',
          fontFeatureSettings: 'normal',
        },
        body: {
          // shopify “flavor”
          fontFeatureSettings: '"ss03"',
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        },

        // optional: make paragraph spacing less “browser default”
        p: {
          marginBlockStart: '0.9em',
          marginBlockEnd: '0.9em',
        },
      },
    },

    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 999,
          paddingInline: 14,
          paddingBlock: 8,
          letterSpacing: '-0.005em',
        },
        sizeLarge: {
          paddingInline: 18,
          paddingBlock: 10,
        },
      },
    },

    MuiPaper: { styleOverrides: { root: { borderRadius: 18 } } },
    MuiCard: { styleOverrides: { root: { borderRadius: 18 } } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 12 } } },
    MuiChip: { styleOverrides: { root: { borderRadius: 999, fontWeight: 600 } } },

    MuiTableCell: {
      styleOverrides: {
        root: {
          paddingTop: 10,
          paddingBottom: 10,
          lineHeight: 1.35,
          fontVariantNumeric: 'tabular-nums',
        },
        head: {
          fontWeight: 600,
          letterSpacing: '-0.004em',
          color: '#0b102e',
          backgroundColor: '#f1f5f9',
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:hover': { backgroundColor: '#f8fafc' },
        },
      },
    },

    // tiny but high impact: link text tends to look nicer w/ consistent underline behavior
    MuiLink: {
      defaultProps: { underline: 'hover' },
      styleOverrides: {
        root: {
          textUnderlineOffset: '0.18em',
        },
      },
    },
  },
})

theme = responsiveFontSizes(theme)

export default theme