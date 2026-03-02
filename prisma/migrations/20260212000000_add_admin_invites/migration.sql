-- CreateTable
CREATE TABLE "public"."AdminInvite" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "public"."Role" NOT NULL DEFAULT 'ADMIN',
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdByUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ipCreated" TEXT,
    "uaCreated" TEXT,
    "ipUsed" TEXT,
    "uaUsed" TEXT,

    CONSTRAINT "AdminInvite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminInvite_tokenHash_key" ON "public"."AdminInvite"("tokenHash");

-- CreateIndex
CREATE INDEX "AdminInvite_email_idx" ON "public"."AdminInvite"("email");

-- CreateIndex
CREATE INDEX "AdminInvite_createdByUserId_idx" ON "public"."AdminInvite"("createdByUserId");

-- CreateIndex
CREATE INDEX "AdminInvite_expiresAt_idx" ON "public"."AdminInvite"("expiresAt");

-- AddForeignKey
ALTER TABLE "public"."AdminInvite" ADD CONSTRAINT "AdminInvite_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
