"use client";

import {
  Box,
  Container,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Divider,
  FormControl,
  MenuItem,
  Select,
} from "@mui/material";
import {
  Login as LoginIcon,
  PersonAdd as PersonAddIcon,
  LocalOffer as LocalOfferIcon,
  Article as ArticleIcon,
  Language as LanguageIcon,
  SupportAgent as SupportAgentIcon,
  Info as InfoIcon,
  ManageAccounts as ManageAccountsIcon,
  Logout as LogoutIcon,
  ListAlt as PurchaseOrdersIcon,
  Receipt as ReceiptIcon,
} from "@mui/icons-material";
import Link from "next/link";
import { useTranslations } from "next-intl";

type AccountHubProps = {
  isLoggedIn: boolean;
  userName?: string;
  onLogout?: () => void;
  currentLocale?: string;
  onLocaleChange?: (locale: string) => void;
};

export default function AccountHub({
  isLoggedIn,
  userName,
  onLogout,
  currentLocale = "en",
  onLocaleChange,
}: AccountHubProps) {
  const t = useTranslations("account_hub");

  return (
    <Container maxWidth="sm" sx={{ py: isLoggedIn ? 4 : 6 , px: isLoggedIn ? 0 : 2 }}>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 700 }}>
        {isLoggedIn ? t("title_logged_in") : t("title_guest")}
      </Typography>

      {isLoggedIn && userName && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="body1" color="text.secondary">
            {t("welcome_back", { name: userName })}
          </Typography>
        </Box>
      )}

      {/* Auth Block (Guest Only) */}
      {!isLoggedIn && (
        <>
          <Paper variant="outlined" sx={{ mb: 3 }}>
            <List disablePadding>
              <ListItem disablePadding>
                <ListItemButton component={Link} href="/login">
                  <ListItemIcon>
                    <LoginIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary={t("login")}
                    secondary={t("login_desc")}
                  />
                </ListItemButton>
              </ListItem>
              <Divider />
              <ListItem disablePadding>
                <ListItemButton component={Link} href="/request-account">
                  <ListItemIcon>
                    <PersonAddIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary={t("request_account")}
                    secondary={t("request_account_desc")}
                  />
                </ListItemButton>
              </ListItem>
            </List>
          </Paper>
        </>
      )}

      {/* Account Section (Logged-in Only) */}
      {isLoggedIn && (
        <>
          <Typography
            variant="overline"
            sx={{ display: "block", mb: 1, color: "text.secondary" }}
          >
            {t("section_account")}
          </Typography>
          <Paper variant="outlined" sx={{ mb: 3 }}>
            <List disablePadding>
              <ListItem disablePadding>
                <ListItemButton component={Link} href="/orders">
                  <ListItemIcon>
                    <ReceiptIcon />
                  </ListItemIcon>
                  <ListItemText primary={t("purchase_orders")} />
                </ListItemButton>
              </ListItem>
              <Divider />
              <ListItem disablePadding>
                <ListItemButton component={Link} href="/purchase-orders">
                  <ListItemIcon>
                    <PurchaseOrdersIcon />
                  </ListItemIcon>
                  <ListItemText primary={t("purchase_orders_upload")} />
                </ListItemButton>
              </ListItem>
              <Divider />
              <ListItem disablePadding>
                <ListItemButton component={Link} href="/account/details">
                  <ListItemIcon>
                    <ManageAccountsIcon />
                  </ListItemIcon>
                  <ListItemText primary={t("account_details")} />
                </ListItemButton>
              </ListItem>
              <Divider />
              <ListItem disablePadding>
                <ListItemButton
                  onClick={onLogout}
                  sx={{ color: "error.main" }}
                >
                  <ListItemIcon>
                    <LogoutIcon sx={{ color: "error.main" }} />
                  </ListItemIcon>
                  <ListItemText primary={t("logout")} />
                </ListItemButton>
              </ListItem>
            </List>
          </Paper>
        </>
      )}

      {/* Content Links */}
      <Typography
        variant="overline"
        sx={{ display: "block", mb: 1, color: "text.secondary" }}
      >
        {t("section_content")}
      </Typography>
      <Paper variant="outlined" sx={{ mb: 3 }}>
        <List disablePadding>
          <ListItem disablePadding>
            <ListItemButton component={Link} href="/promotions">
              <ListItemIcon>
                <LocalOfferIcon />
              </ListItemIcon>
              <ListItemText primary={t("deals")} />
            </ListItemButton>
          </ListItem>
          <Divider />
          <ListItem disablePadding>
            <ListItemButton component={Link} href="/blogs">
              <ListItemIcon>
                <ArticleIcon />
              </ListItemIcon>
              <ListItemText primary={t("blogs")} />
            </ListItemButton>
          </ListItem>
        </List>
      </Paper>

      {/* Utilities */}
      <Typography
        variant="overline"
        sx={{ display: "block", mb: 1, color: "text.secondary" }}
      >
        {t("section_utilities")}
      </Typography>
      <Paper variant="outlined">
        <List disablePadding>
          <ListItem disablePadding>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                width: "100%",
                px: 2,
                py: 1,
                gap: 1.5,
              }}
            >
              <ListItemIcon sx={{ minWidth: 45 }}>
                <LanguageIcon />
              </ListItemIcon>
              <ListItemText primary={t("language")} />
              <FormControl size="small" sx={{ minWidth: 88, ml: "auto" }}>
                <Select
                  value={currentLocale}
                  aria-label={t("language")}
                  sx={{
                    fontSize: "0.875rem",
                    "& .MuiSelect-select": { py: 0.5 },
                  }}
                  onChange={(event) => {
                    onLocaleChange?.(event.target.value);
                  }}
                >
                  <MenuItem value="en">EN</MenuItem>
                  <MenuItem value="fr">FR</MenuItem>
                  <MenuItem value="zh">中文</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </ListItem>
          <Divider />
          <ListItem disablePadding>
            <ListItemButton component={Link} href="/contact">
              <ListItemIcon>
                <SupportAgentIcon />
              </ListItemIcon>
              <ListItemText primary={t("support")} />
            </ListItemButton>
          </ListItem>
          <Divider />
          <ListItem disablePadding>
            <ListItemButton component={Link} href="/our-story">
              <ListItemIcon>
                <InfoIcon />
              </ListItemIcon>
              <ListItemText primary={t("our_story")} />
            </ListItemButton>
          </ListItem>
        </List>
      </Paper>
    </Container>
  );
}
