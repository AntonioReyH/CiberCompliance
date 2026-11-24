-- AlterTable
ALTER TABLE `control` ADD COLUMN `creadoPorId` INTEGER NULL;

-- AlterTable
ALTER TABLE `hito` ADD COLUMN `asignadoAId` INTEGER NULL,
    ADD COLUMN `verificadoPorId` INTEGER NULL;

-- AlterTable
ALTER TABLE `incidente` ADD COLUMN `creadoPorId` INTEGER NULL;

-- AlterTable
ALTER TABLE `norma` ADD COLUMN `creadoPorId` INTEGER NULL;

-- AlterTable
ALTER TABLE `reporteanci` ADD COLUMN `generadoPorId` INTEGER NULL;

-- AddForeignKey
ALTER TABLE `Norma` ADD CONSTRAINT `Norma_creadoPorId_fkey` FOREIGN KEY (`creadoPorId`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Control` ADD CONSTRAINT `Control_creadoPorId_fkey` FOREIGN KEY (`creadoPorId`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Hito` ADD CONSTRAINT `Hito_asignadoAId_fkey` FOREIGN KEY (`asignadoAId`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Hito` ADD CONSTRAINT `Hito_verificadoPorId_fkey` FOREIGN KEY (`verificadoPorId`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Incidente` ADD CONSTRAINT `Incidente_creadoPorId_fkey` FOREIGN KEY (`creadoPorId`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ReporteANCI` ADD CONSTRAINT `ReporteANCI_generadoPorId_fkey` FOREIGN KEY (`generadoPorId`) REFERENCES `Usuario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
