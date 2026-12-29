CREATE TABLE `clicks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sessionId` varchar(64) NOT NULL,
	`demo` varchar(32) NOT NULL,
	`itemId` varchar(64) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `clicks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `leads` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sessionId` varchar(64) NOT NULL,
	`demo` varchar(32) NOT NULL,
	`name` varchar(320),
	`email` varchar(320) NOT NULL,
	`primaryItemId` varchar(64),
	`similarItemId` varchar(64),
	`viewedItemIds` json,
	`respondedInSec` int,
	`status` varchar(32) NOT NULL DEFAULT 'sequence-sent',
	`emails` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `leads_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` varchar(64) NOT NULL,
	`demo` varchar(32) NOT NULL DEFAULT 'roofing',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`lastSeenAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`)
);
