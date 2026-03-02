import { Container, Typography, Box } from "@mui/material";

import { useTranslations } from "next-intl";

export default function OurStoryPage() {
  const t = useTranslations("our_story");

  return (
    <Container
      maxWidth="md"
      sx={{
        py: { xs: 4, md: 6 },
      }}
    >
      <Typography
        component="h1"
        variant="h4"
        sx={{ fontWeight: 600, mb: 3 }}
      >
        {t("title")}
      </Typography>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
        <Typography variant="body1">
          {t("p1")}
        </Typography>
        <Typography variant="body1">
          {t("p2")}
        </Typography>
        <Typography variant="body1">
          {t("p3")}
        </Typography>
        <Typography variant="body1">
          {t("p4")}
        </Typography>
        <Typography variant="body1">
          {t("p5")}
        </Typography>
      </Box>
    </Container>
  );
}
