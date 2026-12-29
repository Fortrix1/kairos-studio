CREATE TABLE `contactRequests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(320) NOT NULL,
	`email` varchar(320) NOT NULL,
	`businessType` varchar(64),
	`website` varchar(320),
	`message` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `contactRequests_id` PRIMARY KEY(`id`)
);
