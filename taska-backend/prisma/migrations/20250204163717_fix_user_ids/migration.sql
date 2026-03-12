/*
  Warnings:

  - Made the column `privateId` on table `User` required. This step will fail if there are existing NULL values in that column.
  - Made the column `publicId` on table `User` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "User" ALTER COLUMN "privateId" SET NOT NULL,
ALTER COLUMN "publicId" SET NOT NULL;
