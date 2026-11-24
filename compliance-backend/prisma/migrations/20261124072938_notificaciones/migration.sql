/*
  Warnings:

  - You are about to drop the column `mfaActivo` on the `usuario` table. All the data in the column will be lost.
  - You are about to drop the column `mfaSecret` on the `usuario` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `comentario` ADD COLUMN `incidenteId` INTEGER NULL,
    ADD COLUMN `pasoMitigacionId` INTEGER NULL;

-- AlterTable
ALTER TABLE `policy` ADD COLUMN `isActive` BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE `reporteanci` ADD COLUMN `contenidoMd` LONGTEXT NULL;

-- AlterTable
ALTER TABLE `usuario` DROP COLUMN `mfaActivo`,
    DROP COLUMN `mfaSecret`,
    ADD COLUMN `ultimoAcceso` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `Notificacion` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `titulo` VARCHAR(191) NOT NULL,
    `descripcion` TEXT NULL,
    `modulo` VARCHAR(191) NOT NULL,
    `rutaDestino` VARCHAR(191) NOT NULL,
    `completada` BOOLEAN NOT NULL DEFAULT false,
    `notaCompletacion` TEXT NULL,
    `fechaCreacion` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `fechaCompletada` DATETIME(3) NULL,
    `usuarioId` INTEGER NOT NULL,
    `creadoPorId` INTEGER NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_ControlNormas` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_ControlNormas_AB_unique`(`A`, `B`),
    INDEX `_ControlNormas_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Notificacion` ADD CONSTRAINT `Notificacion_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `Usuario`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notificacion` ADD CONSTRAINT `Notificacion_creadoPorId_fkey` FOREIGN KEY (`creadoPorId`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Comentario` ADD CONSTRAINT `Comentario_incidenteId_fkey` FOREIGN KEY (`incidenteId`) REFERENCES `Incidente`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Comentario` ADD CONSTRAINT `Comentario_pasoMitigacionId_fkey` FOREIGN KEY (`pasoMitigacionId`) REFERENCES `PasoMitigacion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_ControlNormas` ADD CONSTRAINT `_ControlNormas_A_fkey` FOREIGN KEY (`A`) REFERENCES `Control`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_ControlNormas` ADD CONSTRAINT `_ControlNormas_B_fkey` FOREIGN KEY (`B`) REFERENCES `Norma`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
