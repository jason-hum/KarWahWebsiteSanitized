-- UpdateData
UPDATE "Insight"
SET "status" = 'AWAITING_PUBLICATION'
WHERE "status" = 'PUBLISHED' AND "publishedAt" > CURRENT_TIMESTAMP;
