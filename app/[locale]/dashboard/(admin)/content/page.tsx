import { getAuth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import { Box, Stack, Typography } from "@mui/material";
import { loadHomeContent } from "@/lib/admin/content-actions";
import { ContentEditor } from "./ContentEditor";

export default async function ContentEditorPage() {
  const auth = await getAuth();
  if (!auth || auth.role !== "ADMIN") {
    redirect("/");
  }

  const contentState = await loadHomeContent();

  return (
    <Box sx={{ p: { xs: 1, md: 0 } }}>
      <Stack spacing={1} sx={{ mb: 3 }}>
        <Typography variant="h5" fontWeight={600}>
          Home Content Editor
        </Typography>
        <Typography color="text.secondary">
          Edit home page content for all locales, manage trust chip visibility, and update brand assets.
          Changes require confirmation and propagate instantly via cache revalidation.
        </Typography>
      </Stack>

      <ContentEditor initialState={contentState} />
    </Box>
  );
}
