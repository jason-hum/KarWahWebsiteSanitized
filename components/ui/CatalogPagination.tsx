"use client";

import Pagination from "@mui/material/Pagination";
import Stack from "@mui/material/Stack";
import { useRouter } from "@/i18n/navigation";

type CatalogPaginationProps = {
  page: number;
  totalPages: number;
  total: number;
  q?: string;
  category?: string;
  brand?: string;
  sort?: string;
};

export default function CatalogPagination({
  page,
  totalPages,
  total,
  q,
  category,
  brand,
  sort,
}: CatalogPaginationProps) {
  const router = useRouter();

  if (totalPages <= 1 && total === 0) return null;

  const handleChange = (_: React.ChangeEvent<unknown>, value: number) => {
    const params = new URLSearchParams();
    if (q?.trim()) params.set("q", q.trim());
    if (category && category !== "all") params.set("category", category);
    if (brand && brand !== "all") params.set("brand", brand);
    if (sort) params.set("sort", sort);
    params.set("page", value.toString());
    const query = params.toString();
    router.push(`/catalog${query ? `?${query}` : ""}`);
  };

  return (
    <Stack alignItems="center" sx={{ mt: 3, mb: 2 }}>
      {totalPages > 1 && (
        <Pagination
          color="primary"
          page={page}
          count={totalPages}
          onChange={handleChange}
        />
      )}
    </Stack>
  );
}
