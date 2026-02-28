"use client";

import * as React from "react";
import { Link, usePathname } from "@/i18n/navigation";
import {
  Box,
  CssBaseline,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Badge,
  Chip,
} from "@mui/material";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { LogoutButton } from "@/components/navigation/LogoutButton";

export const drawerWidth = 280;

export interface NavItem {
  key: string;
  href: string;
  icon: React.ReactNode;
  badge?: string;
  chip?: string;
}

interface DashboardShellProps {
  children: React.ReactNode;
  navItems: NavItem[];
  sidebarTitle: string;
  footerContent?: React.ReactNode;
  headerIcon?: React.ReactNode;
}

function SidebarContent({
  navItems,
  sidebarTitle,
  footerContent,
  headerIcon,
}: {
  navItems: NavItem[];
  sidebarTitle: string;
  footerContent?: React.ReactNode;
  headerIcon?: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <Box
      role="navigation"
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* header */}
      <Box sx={{ display: "flex", alignItems: "center", height: 64, px: 2 }}>
        {headerIcon}
        <Typography variant="subtitle1" fontWeight={600} sx={{ ml: headerIcon ? 1 : 0 }}>
          {sidebarTitle}
        </Typography>
      </Box>

      {/* search */}
      {/* <Box sx={{ px: 2, pb: 1 }}>
        <TextField
          size="small"
          placeholder={sidebarSearchPlaceholder}
          fullWidth
          InputProps={{
            startAdornment: (
              <SearchIcon fontSize="small" sx={{ mr: 1, color: "text.secondary" }} />
            ),
          }}
        />
      </Box> */}

      <Divider />

      {/* nav list */}
      <List sx={{ flex: 1, py: 1 }}>
        {navItems.map((item) => {
          const selected = pathname === item.href;
          return (
            <ListItem key={item.href} disablePadding>
              <ListItemButton
                component={Link}
                href={item.href}
                selected={selected}
                sx={{ borderRadius: 1, mx: 1 }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
                <ListItemText
                  primary={item.key}
                  primaryTypographyProps={{ sx: { textTransform: "none" } }}
                />
                {item.badge ? (
                  <Badge
                    color={selected ? "primary" : "default"}
                    badgeContent={item.badge}
                    sx={{ mr: 1 }}
                  />
                ) : item.chip ? (
                  <Chip
                    label={item.chip}
                    size="small"
                    color={selected ? "primary" : "default"}
                    sx={{ mr: 1, fontSize: "0.75rem" }}
                  />
                ) : (
                  <ChevronRightIcon sx={{ color: "text.disabled" }} />
                )}
              </ListItemButton>
            </ListItem>
          );
        })}
        <Divider />
        <ListItem>
          <ListItemButton>
            <LogoutButton />
          </ListItemButton>
        </ListItem>
      </List>

      {footerContent && (
        <Box sx={{ p: 2, color: "text.secondary", fontSize: 12 }}>
          {footerContent}
        </Box>
      )}
    </Box>
  );
}

function Sidebar({
  navItems,
  sidebarTitle,
  footerContent,
  headerIcon,
}: {
  navItems: NavItem[];
  sidebarTitle: string;
  footerContent?: React.ReactNode;
  headerIcon?: React.ReactNode;
}) {
  return (
    <Box
      component="aside"
      sx={{
        width: { md: drawerWidth },
        flexShrink: { md: 0 },
      }}
      aria-label="sidebar"
    >
      {/* Mobile: no sidebar - hidden completely */}

      {/* desktop inline sidebar (no Drawer = not fixed) */}
      <Box
        sx={{
          display: { xs: "none", md: "block" },
          width: drawerWidth,
          borderRight: 1,
          borderColor: "divider",
        }}
      >
        <SidebarContent
          navItems={navItems}
          sidebarTitle={sidebarTitle}
          footerContent={footerContent}
          headerIcon={headerIcon}
        />
      </Box>
    </Box>
  );
}

export default function DashboardShell({
  children,
  navItems,
  sidebarTitle,
  footerContent,
  headerIcon,
}: DashboardShellProps) {
  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
      }}
    >
      <CssBaseline />

      <Sidebar
        navItems={navItems}
        sidebarTitle={sidebarTitle}
        footerContent={footerContent}
        headerIcon={headerIcon}
      />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          px: { xs: 2, md: 3 },
          py: { xs: 2, md: 3 },
        }}
      >
        {/* No mobile header - dashboard not accessible on mobile */}

        {children}
      </Box>
    </Box>
  );
}
