-- AlterTable
ALTER TABLE `billing_orders` ADD COLUMN `type` ENUM('PURCHASE', 'RENEWAL') NOT NULL DEFAULT 'PURCHASE',
    ADD COLUMN `renewalKey` VARCHAR(128) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `billing_orders_renewalKey_key` ON `billing_orders`(`renewalKey`);
