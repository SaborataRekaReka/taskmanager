/*
  Warnings:

  - You are about to drop the column `isPublic` on the `List` table. All the data in the column will be lost.
  - You are about to drop the column `publicId` on the `List` table. All the data in the column will be lost.
  - You are about to drop the `SharedList` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "SharedList" DROP CONSTRAINT "SharedList_listId_fkey";

-- DropForeignKey
ALTER TABLE "SharedList" DROP CONSTRAINT "SharedList_userId_fkey";

-- DropIndex
DROP INDEX "List_publicId_key";

-- AlterTable
ALTER TABLE "List" DROP COLUMN "isPublic",
DROP COLUMN "publicId",
ADD COLUMN     "canEdit" BOOLEAN,
ADD COLUMN     "shareableLink" TEXT,
ALTER COLUMN "title" DROP DEFAULT;

-- DropTable
DROP TABLE "SharedList";
