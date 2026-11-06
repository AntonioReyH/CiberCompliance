/*
  Warnings:

  - The primary key for the `archivoadjunto` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `archivoadjunto` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `subidoPorId` on the `archivoadjunto` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `normaId` on the `archivoadjunto` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `controlId` on the `archivoadjunto` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `hitoId` on the `archivoadjunto` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `usuarioId` on the `auditlog` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - The primary key for the `comentario` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `comentario` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `autorId` on the `comentario` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `normaId` on the `comentario` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `controlId` on the `comentario` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `evaluacionId` on the `comentario` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `hitoId` on the `comentario` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - The primary key for the `control` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `control` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - The primary key for the `evaluacion` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `evaluacion` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - The primary key for the `hito` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `hito` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `parentHitoId` on the `hito` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `controlId` on the `hito` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `evaluacionId` on the `hito` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - The primary key for the `incidente` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `incidente` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - The primary key for the `norma` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `norma` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - The primary key for the `pasomitigacion` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `pasomitigacion` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `incidenteId` on the `pasomitigacion` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - The primary key for the `policy` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `policy` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - The primary key for the `reporteanci` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `reporteanci` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `incidenteId` on the `reporteanci` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - The primary key for the `usuario` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `id` on the `usuario` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to alter the column `policyId` on the `usuario` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `Int`.
  - You are about to drop the `solicitudarco` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[codigo]` on the table `ArchivoAdjunto` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[codigo]` on the table `Comentario` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[codigo]` on the table `Control` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[codigo]` on the table `Evaluacion` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[codigo]` on the table `Hito` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[codigo]` on the table `Incidente` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[codigo]` on the table `Norma` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[codigo]` on the table `PasoMitigacion` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[codigo]` on the table `Policy` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[codigo]` on the table `ReporteANCI` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[codigo]` on the table `Usuario` will be added. If there are existing duplicate values, this will fail.
  - The required column `codigo` was added to the `ArchivoAdjunto` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - The required column `codigo` was added to the `Comentario` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `codigo` to the `Control` table without a default value. This is not possible if the table is not empty.
  - Added the required column `codigo` to the `Evaluacion` table without a default value. This is not possible if the table is not empty.
  - The required column `codigo` was added to the `Hito` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - Added the required column `codigo` to the `Incidente` table without a default value. This is not possible if the table is not empty.
  - Added the required column `codigo` to the `Norma` table without a default value. This is not possible if the table is not empty.
  - The required column `codigo` was added to the `PasoMitigacion` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - The required column `codigo` was added to the `Policy` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - The required column `codigo` was added to the `ReporteANCI` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - The required column `codigo` was added to the `Usuario` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.

*/
-- DropForeignKey
ALTER TABLE `archivoadjunto` DROP FOREIGN KEY `ArchivoAdjunto_controlId_fkey`;

-- DropForeignKey
ALTER TABLE `archivoadjunto` DROP FOREIGN KEY `ArchivoAdjunto_hitoId_fkey`;

-- DropForeignKey
ALTER TABLE `archivoadjunto` DROP FOREIGN KEY `ArchivoAdjunto_normaId_fkey`;

-- DropForeignKey
ALTER TABLE `archivoadjunto` DROP FOREIGN KEY `ArchivoAdjunto_subidoPorId_fkey`;

-- DropForeignKey
ALTER TABLE `auditlog` DROP FOREIGN KEY `AuditLog_usuarioId_fkey`;

-- DropForeignKey
ALTER TABLE `comentario` DROP FOREIGN KEY `Comentario_autorId_fkey`;

-- DropForeignKey
ALTER TABLE `comentario` DROP FOREIGN KEY `Comentario_controlId_fkey`;

-- DropForeignKey
ALTER TABLE `comentario` DROP FOREIGN KEY `Comentario_evaluacionId_fkey`;

-- DropForeignKey
ALTER TABLE `comentario` DROP FOREIGN KEY `Comentario_hitoId_fkey`;

-- DropForeignKey
ALTER TABLE `comentario` DROP FOREIGN KEY `Comentario_normaId_fkey`;

-- DropForeignKey
ALTER TABLE `hito` DROP FOREIGN KEY `Hito_controlId_fkey`;

-- DropForeignKey
ALTER TABLE `hito` DROP FOREIGN KEY `Hito_evaluacionId_fkey`;

-- DropForeignKey
ALTER TABLE `hito` DROP FOREIGN KEY `Hito_parentHitoId_fkey`;

-- DropForeignKey
ALTER TABLE `pasomitigacion` DROP FOREIGN KEY `PasoMitigacion_incidenteId_fkey`;

-- DropForeignKey
ALTER TABLE `reporteanci` DROP FOREIGN KEY `ReporteANCI_incidenteId_fkey`;

-- DropForeignKey
ALTER TABLE `usuario` DROP FOREIGN KEY `Usuario_policyId_fkey`;

-- AlterTable
ALTER TABLE `archivoadjunto` DROP PRIMARY KEY,
    ADD COLUMN `codigo` VARCHAR(191) NOT NULL,
    MODIFY `id` INTEGER NOT NULL AUTO_INCREMENT,
    MODIFY `subidoPorId` INTEGER NULL,
    MODIFY `normaId` INTEGER NULL,
    MODIFY `controlId` INTEGER NULL,
    MODIFY `hitoId` INTEGER NULL,
    ADD PRIMARY KEY (`id`);

-- AlterTable
ALTER TABLE `auditlog` MODIFY `usuarioId` INTEGER NULL;

-- AlterTable
ALTER TABLE `comentario` DROP PRIMARY KEY,
    ADD COLUMN `codigo` VARCHAR(191) NOT NULL,
    MODIFY `id` INTEGER NOT NULL AUTO_INCREMENT,
    MODIFY `autorId` INTEGER NULL,
    MODIFY `normaId` INTEGER NULL,
    MODIFY `controlId` INTEGER NULL,
    MODIFY `evaluacionId` INTEGER NULL,
    MODIFY `hitoId` INTEGER NULL,
    ADD PRIMARY KEY (`id`);

-- AlterTable
ALTER TABLE `control` DROP PRIMARY KEY,
    ADD COLUMN `codigo` VARCHAR(191) NOT NULL,
    MODIFY `id` INTEGER NOT NULL AUTO_INCREMENT,
    ADD PRIMARY KEY (`id`);

-- AlterTable
ALTER TABLE `evaluacion` DROP PRIMARY KEY,
    ADD COLUMN `codigo` VARCHAR(191) NOT NULL,
    MODIFY `id` INTEGER NOT NULL AUTO_INCREMENT,
    ADD PRIMARY KEY (`id`);

-- AlterTable
ALTER TABLE `hito` DROP PRIMARY KEY,
    ADD COLUMN `codigo` VARCHAR(191) NOT NULL,
    MODIFY `id` INTEGER NOT NULL AUTO_INCREMENT,
    MODIFY `parentHitoId` INTEGER NULL,
    MODIFY `controlId` INTEGER NULL,
    MODIFY `evaluacionId` INTEGER NULL,
    ADD PRIMARY KEY (`id`);

-- AlterTable
ALTER TABLE `incidente` DROP PRIMARY KEY,
    ADD COLUMN `codigo` VARCHAR(191) NOT NULL,
    MODIFY `id` INTEGER NOT NULL AUTO_INCREMENT,
    ADD PRIMARY KEY (`id`);

-- AlterTable
ALTER TABLE `norma` DROP PRIMARY KEY,
    ADD COLUMN `codigo` VARCHAR(191) NOT NULL,
    MODIFY `id` INTEGER NOT NULL AUTO_INCREMENT,
    ADD PRIMARY KEY (`id`);

-- AlterTable
ALTER TABLE `pasomitigacion` DROP PRIMARY KEY,
    ADD COLUMN `codigo` VARCHAR(191) NOT NULL,
    MODIFY `id` INTEGER NOT NULL AUTO_INCREMENT,
    MODIFY `incidenteId` INTEGER NOT NULL,
    ADD PRIMARY KEY (`id`);

-- AlterTable
ALTER TABLE `policy` DROP PRIMARY KEY,
    ADD COLUMN `codigo` VARCHAR(191) NOT NULL,
    MODIFY `id` INTEGER NOT NULL AUTO_INCREMENT,
    ADD PRIMARY KEY (`id`);

-- AlterTable
ALTER TABLE `reporteanci` DROP PRIMARY KEY,
    ADD COLUMN `codigo` VARCHAR(191) NOT NULL,
    MODIFY `id` INTEGER NOT NULL AUTO_INCREMENT,
    MODIFY `incidenteId` INTEGER NOT NULL,
    ADD PRIMARY KEY (`id`);

-- AlterTable
ALTER TABLE `usuario` DROP PRIMARY KEY,
    ADD COLUMN `codigo` VARCHAR(191) NOT NULL,
    MODIFY `id` INTEGER NOT NULL AUTO_INCREMENT,
    MODIFY `policyId` INTEGER NOT NULL,
    ADD PRIMARY KEY (`id`);

-- DropTable
DROP TABLE `solicitudarco`;

-- CreateIndex
CREATE UNIQUE INDEX `ArchivoAdjunto_codigo_key` ON `ArchivoAdjunto`(`codigo`);

-- CreateIndex
CREATE UNIQUE INDEX `Comentario_codigo_key` ON `Comentario`(`codigo`);

-- CreateIndex
CREATE UNIQUE INDEX `Control_codigo_key` ON `Control`(`codigo`);

-- CreateIndex
CREATE UNIQUE INDEX `Evaluacion_codigo_key` ON `Evaluacion`(`codigo`);

-- CreateIndex
CREATE UNIQUE INDEX `Hito_codigo_key` ON `Hito`(`codigo`);

-- CreateIndex
CREATE UNIQUE INDEX `Incidente_codigo_key` ON `Incidente`(`codigo`);

-- CreateIndex
CREATE UNIQUE INDEX `Norma_codigo_key` ON `Norma`(`codigo`);

-- CreateIndex
CREATE UNIQUE INDEX `PasoMitigacion_codigo_key` ON `PasoMitigacion`(`codigo`);

-- CreateIndex
CREATE UNIQUE INDEX `Policy_codigo_key` ON `Policy`(`codigo`);

-- CreateIndex
CREATE UNIQUE INDEX `ReporteANCI_codigo_key` ON `ReporteANCI`(`codigo`);

-- CreateIndex
CREATE UNIQUE INDEX `Usuario_codigo_key` ON `Usuario`(`codigo`);

-- AddForeignKey
ALTER TABLE `Usuario` ADD CONSTRAINT `Usuario_policyId_fkey` FOREIGN KEY (`policyId`) REFERENCES `Policy`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Hito` ADD CONSTRAINT `Hito_parentHitoId_fkey` FOREIGN KEY (`parentHitoId`) REFERENCES `Hito`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Hito` ADD CONSTRAINT `Hito_controlId_fkey` FOREIGN KEY (`controlId`) REFERENCES `Control`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Hito` ADD CONSTRAINT `Hito_evaluacionId_fkey` FOREIGN KEY (`evaluacionId`) REFERENCES `Evaluacion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PasoMitigacion` ADD CONSTRAINT `PasoMitigacion_incidenteId_fkey` FOREIGN KEY (`incidenteId`) REFERENCES `Incidente`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ReporteANCI` ADD CONSTRAINT `ReporteANCI_incidenteId_fkey` FOREIGN KEY (`incidenteId`) REFERENCES `Incidente`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditLog` ADD CONSTRAINT `AuditLog_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ArchivoAdjunto` ADD CONSTRAINT `ArchivoAdjunto_subidoPorId_fkey` FOREIGN KEY (`subidoPorId`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ArchivoAdjunto` ADD CONSTRAINT `ArchivoAdjunto_normaId_fkey` FOREIGN KEY (`normaId`) REFERENCES `Norma`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ArchivoAdjunto` ADD CONSTRAINT `ArchivoAdjunto_controlId_fkey` FOREIGN KEY (`controlId`) REFERENCES `Control`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ArchivoAdjunto` ADD CONSTRAINT `ArchivoAdjunto_hitoId_fkey` FOREIGN KEY (`hitoId`) REFERENCES `Hito`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Comentario` ADD CONSTRAINT `Comentario_autorId_fkey` FOREIGN KEY (`autorId`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Comentario` ADD CONSTRAINT `Comentario_normaId_fkey` FOREIGN KEY (`normaId`) REFERENCES `Norma`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Comentario` ADD CONSTRAINT `Comentario_controlId_fkey` FOREIGN KEY (`controlId`) REFERENCES `Control`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Comentario` ADD CONSTRAINT `Comentario_evaluacionId_fkey` FOREIGN KEY (`evaluacionId`) REFERENCES `Evaluacion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Comentario` ADD CONSTRAINT `Comentario_hitoId_fkey` FOREIGN KEY (`hitoId`) REFERENCES `Hito`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
