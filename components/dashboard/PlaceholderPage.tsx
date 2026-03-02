import { Box, Typography } from "@mui/material";
import * as React from "react";

interface PlaceholderPageProps {
  title: string;
  message: string;
}

export function PlaceholderPage({ title, message }: PlaceholderPageProps) {
  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Typography variant="h5" sx={{ mb: 1.5, fontWeight: 600 }}>
        {title}
      </Typography>
      <Typography color="text.secondary">{message}</Typography>
    </Box>
  );
}

