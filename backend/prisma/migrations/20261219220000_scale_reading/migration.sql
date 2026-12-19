-- CreateTable
CREATE TABLE "ScaleReading" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "pointId" TEXT NOT NULL,
    "weightG" INTEGER NOT NULL,
    "eventId" TEXT NOT NULL,
    "receivedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ScaleReading_pointId_fkey" FOREIGN KEY ("pointId") REFERENCES "CollectionPoint" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "ScaleReading_pointId_eventId_key" ON "ScaleReading"("pointId", "eventId");

-- CreateIndex
CREATE INDEX "ScaleReading_pointId_receivedAt_idx" ON "ScaleReading"("pointId", "receivedAt");
