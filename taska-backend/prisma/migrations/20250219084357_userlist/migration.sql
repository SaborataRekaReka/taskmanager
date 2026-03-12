/*
  Warnings:

  - Made the column `canEdit` on table `List` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "List" ALTER COLUMN "canEdit" SET NOT NULL,
ALTER COLUMN "canEdit" SET DEFAULT false;

-- CreateTable
CREATE TABLE "UserList" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "listId" INTEGER NOT NULL,

    CONSTRAINT "UserList_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserList_userId_listId_key" ON "UserList"("userId", "listId");

-- AddForeignKey
ALTER TABLE "UserList" ADD CONSTRAINT "UserList_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserList" ADD CONSTRAINT "UserList_listId_fkey" FOREIGN KEY ("listId") REFERENCES "List"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
