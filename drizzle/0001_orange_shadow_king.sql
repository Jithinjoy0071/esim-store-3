CREATE TABLE `api_config` (
	`id` int AUTO_INCREMENT NOT NULL,
	`provider` varchar(50) NOT NULL,
	`accessCode` text,
	`apiKey` text,
	`apiSecret` text,
	`webhookSecret` text,
	`isActive` boolean DEFAULT false,
	`balance` int DEFAULT 0,
	`lastBalanceCheck` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `api_config_id` PRIMARY KEY(`id`),
	CONSTRAINT `api_config_provider_unique` UNIQUE(`provider`)
);
--> statement-breakpoint
CREATE TABLE `cart_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`packageId` int NOT NULL,
	`quantity` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cart_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `esim_packages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`packageCode` varchar(128) NOT NULL,
	`slug` varchar(128) NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`country` varchar(100) NOT NULL,
	`countryCode` varchar(2) NOT NULL,
	`region` varchar(100),
	`dataAmount` int NOT NULL,
	`validityDays` int NOT NULL,
	`price` int NOT NULL,
	`currency` varchar(3) NOT NULL DEFAULT 'USD',
	`speed` varchar(50),
	`network` text,
	`supportTopUp` boolean DEFAULT false,
	`featured` boolean DEFAULT false,
	`active` boolean DEFAULT true,
	`imageUrl` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `esim_packages_id` PRIMARY KEY(`id`),
	CONSTRAINT `esim_packages_packageCode_unique` UNIQUE(`packageCode`)
);
--> statement-breakpoint
CREATE TABLE `esim_profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderId` int NOT NULL,
	`orderItemId` int NOT NULL,
	`userId` int NOT NULL,
	`iccid` varchar(64) NOT NULL,
	`packageCode` varchar(128) NOT NULL,
	`qrCode` text,
	`activationCode` text,
	`status` enum('active','inactive','expired','cancelled','suspended') NOT NULL DEFAULT 'inactive',
	`dataRemaining` int,
	`expiryDate` timestamp,
	`activatedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `esim_profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `esim_profiles_iccid_unique` UNIQUE(`iccid`)
);
--> statement-breakpoint
CREATE TABLE `order_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`orderId` int NOT NULL,
	`packageId` int NOT NULL,
	`packageCode` varchar(128) NOT NULL,
	`packageName` varchar(255) NOT NULL,
	`quantity` int NOT NULL DEFAULT 1,
	`unitPrice` int NOT NULL,
	`totalPrice` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `order_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`orderNumber` varchar(64) NOT NULL,
	`totalAmount` int NOT NULL,
	`currency` varchar(3) NOT NULL DEFAULT 'USD',
	`status` enum('pending','paid','processing','completed','failed','refunded') NOT NULL DEFAULT 'pending',
	`paymentMethod` varchar(50),
	`paymentId` varchar(255),
	`paymentStatus` varchar(50),
	`customerEmail` varchar(320),
	`customerName` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`paidAt` timestamp,
	CONSTRAINT `orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `orders_orderNumber_unique` UNIQUE(`orderNumber`)
);
