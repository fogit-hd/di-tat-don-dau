CREATE TYPE "QuizQuestionType" AS ENUM ('SINGLE', 'TRUE_FALSE', 'MULTI', 'TEXT');

CREATE TABLE "QuizSet" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "QuizSet_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "QuizSet_ownerId_idx" ON "QuizSet"("ownerId");

CREATE TABLE "QuizQuestion" (
  "id" TEXT NOT NULL,
  "setId" TEXT NOT NULL,
  "position" INTEGER NOT NULL,
  "type" "QuizQuestionType" NOT NULL,
  "prompt" TEXT NOT NULL,
  "options" JSONB NOT NULL,
  "answer" JSONB NOT NULL,
  "explanation" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "QuizQuestion_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "QuizQuestion_setId_position_idx" ON "QuizQuestion"("setId", "position");
ALTER TABLE "QuizSet" ADD CONSTRAINT "QuizSet_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "HostUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QuizQuestion" ADD CONSTRAINT "QuizQuestion_setId_fkey" FOREIGN KEY ("setId") REFERENCES "QuizSet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
