"use client";

import { Box, Container, Typography, Link } from "@mui/material";
import { useTranslations } from "next-intl";
import { Link as LocaleLink } from "@/i18n/navigation";


export default function Footer() {
  const t = useTranslations("footer");
  const currentYear = new Date().getFullYear();
  return (
      <Box sx={{
        backgroundColor: "primary.dark",
        color: "primary.contrastText",
        py: 4
      }}>
        <Container>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 1fr" },
              gap: 4,
            }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 650 }}>
                {t("company_name")}
              </Typography>
              <Typography variant="body2" sx={{ mt: 1, lineHeight: 1.6 }}>
                {t("footer_desc", { year: currentYear })}
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5, lineHeight: 1.6 }}>
                {t("footer_established")}
              </Typography>
              <Link
                component={LocaleLink}
                href="/our-story"
                underline="hover"
                sx={{
                  mt: 0.75,
                  display: { xs: "inline-flex", md: "none" },
                  color: "primary.contrastText",
                  "&:hover": { color: "secondary.light" },
                }}
              >
                {t("our_story")}
              </Link>
            </Box>
            <Box sx={{ display: { xs: "none", md: "block" } }}>
              <Typography variant="h6" sx={{ fontWeight: 650, mb: 1 }}>
                {t("footer_links")}
              </Typography>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
                <Link
                  component={LocaleLink}
                  href="/"
                  color="inherit"
                  underline="hover"
                  sx={{
                    color: "primary.contrastText",
                    "&:hover": { color: "secondary.light" }
                  }}
                >
                  {t("home")}
                </Link>
                <Link
                  component={LocaleLink}
                  href="/catalog"
                  color="inherit"
                  underline="hover"
                  sx={{
                    color: "primary.contrastText",
                    "&:hover": { color: "secondary.light" }
                  }}
                >
                  {t("products")}
                </Link>
                <Link
                  component={LocaleLink}
                  href="/blogs"
                  color="inherit"
                  underline="hover"
                  sx={{
                    color: "primary.contrastText",
                    "&:hover": { color: "secondary.light" }
                  }}
                >
                  {t("blogs")}
                </Link>
                <Link
                  component={LocaleLink}
                  href="/contact"
                  color="inherit"
                  underline="hover"
                  sx={{
                    color: "primary.contrastText",
                    "&:hover": { color: "secondary.light" }
                  }}
                >
                  {t("contact")}
                </Link>
                <Link
                  component={LocaleLink}
                  href="/our-story"
                  color="inherit"
                  underline="hover"
                  sx={{
                    color: "primary.contrastText",
                    "&:hover": { color: "secondary.light" }
                  }}
                >
                  {t("our_story")}
                </Link>
              </Box>
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 650, mb: 1 }}>
                {t("footer_contact")}
              </Typography>
              <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
                {t("address")}
              </Typography>
              <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
                {t("email")}
              </Typography>
              <Typography variant="body2" sx={{ lineHeight: 1.6 }}>
                {t("phone")}
              </Typography>
            </Box>
          </Box>
        </Container>
      </Box>
  )
}
