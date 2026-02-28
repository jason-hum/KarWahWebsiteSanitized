'use client'

import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter'
import { ThemeProvider, CssBaseline } from '@mui/material'
import { SWRConfig } from 'swr'
import theme from '@/theme/theme'

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AppRouterCacheProvider options={{ key: 'mui' }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <SWRConfig value={{ fetcher: (url) => fetch(url).then((res) => res.json()) }}>
          {children}
        </SWRConfig>
      </ThemeProvider>
    </AppRouterCacheProvider>
  )
}