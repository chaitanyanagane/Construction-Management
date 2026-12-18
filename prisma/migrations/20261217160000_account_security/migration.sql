CREATE TABLE "account_security" (
  "userId" TEXT PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "verifiedEmail" TEXT,
  "verifiedAt" TIMESTAMP(3),
  "resetDigest" TEXT UNIQUE,
  "resetExpires" TIMESTAMP(3),
  "verifyDigest" TEXT UNIQUE,
  "verifyExpires" TIMESTAMP(3)
);
