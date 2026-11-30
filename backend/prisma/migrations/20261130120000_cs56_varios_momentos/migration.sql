-- CS-56: una experiencia pasa a tener varios momentos adecuados, en su propia tabla.

-- CreateTable
CREATE TABLE `MomentoExperiencia` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `experienciaId` INTEGER NOT NULL,
    `momento` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `MomentoExperiencia_experienciaId_momento_key`(`experienciaId`, `momento`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Conserva el momento que ya tenía cada experiencia antes de borrar la columna
INSERT INTO `MomentoExperiencia` (`experienciaId`, `momento`)
SELECT `id`, `momentoAdecuado` FROM `Experiencia` WHERE `momentoAdecuado` IS NOT NULL;

-- AlterTable
ALTER TABLE `Experiencia` DROP COLUMN `momentoAdecuado`;

-- AddForeignKey
ALTER TABLE `MomentoExperiencia` ADD CONSTRAINT `MomentoExperiencia_experienciaId_fkey` FOREIGN KEY (`experienciaId`) REFERENCES `Experiencia`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
