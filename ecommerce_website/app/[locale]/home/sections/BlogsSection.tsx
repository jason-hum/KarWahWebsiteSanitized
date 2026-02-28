"use client";

import React from "react";
import { Box, Button, Card, CardActionArea, Grid, Stack, Typography } from "@mui/material";
import { Link } from "@/i18n/navigation";
import {
  SectionContainer,
  SectionHeading,
  outlinedCardSx,
  typographyScale,
} from "../ui";
import { useTranslations } from "next-intl";

type BlogCard = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string | null;
  coverImageUrl?: string | null;
};

function formatDate(value: string | null) {
  if (!value) return "";
  return value.slice(0, 10);
}

export default function BlogsSection({
  items,
  showMore = false,
}: {
  items: BlogCard[];
  showMore?: boolean;
}) {
  const t = useTranslations("home");

  if (!items.length) {
    return null;
  }

  return (
    <SectionContainer>
      <Stack spacing={1} sx={{ mb: 3 }}>
        <SectionHeading>{t("blogs_title")}</SectionHeading>
        <Typography color="text.secondary">{t("blogs_subtitle")}</Typography>
      </Stack>
      <Grid container spacing={2.5}>
        {items.map((item) => (
          <Grid key={item.id} size={{ xs: 12, md: 4 }}>
            <Card
              variant="outlined"
              sx={{
                height: "100%",
                width: "100%",
                maxWidth: 339,
                mx: "auto",
                ...outlinedCardSx,
              }}
            >
              <CardActionArea
                component={Link}
                href={`/blogs/${item.slug}`}
                sx={{ height: "100%", p: 2 }}
              >
                <Stack spacing={1}>
                  {item.coverImageUrl && (
                    <Box
                      component="img"
                      src={item.coverImageUrl}
                      alt={item.title}
                      sx={{ width: "100%", height: 160, objectFit: "cover", borderRadius: 1 }}
                    />
                  )}
                  <Typography variant="overline" color="text.secondary">
                    {formatDate(item.publishedAt)}
                  </Typography>
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 600, fontSize: typographyScale.heading }}
                  >
                    {item.title}
                  </Typography>
                  <Typography color="text.secondary" sx={{ fontSize: typographyScale.body }}>
                    {item.excerpt}
                  </Typography>
                  <Box sx={{ pt: 1 }}>
                    <Typography color="primary.main" sx={{ fontWeight: 600 }}>
                    {t("blogs_cta")}
                    </Typography>
                  </Box>
                </Stack>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
      {showMore && (
        <Box sx={{ mt: 3, display: "flex" }}>
          <Button
            component={Link}
            href="/blogs"
            variant="outlined"
            size="medium"
            sx={{ fontWeight: 600, textTransform: "none", borderColor: "grey.300" }}
          >
            {t("blogs_show_more")}
          </Button>
        </Box>
      )}
    </SectionContainer>
  );
}
