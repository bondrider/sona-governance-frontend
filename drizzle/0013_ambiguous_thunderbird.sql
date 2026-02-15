CREATE TABLE `error_log_archives` (
	`id` int AUTO_INCREMENT NOT NULL,
	`archiveName` varchar(255) NOT NULL,
	`errorCount` int NOT NULL,
	`payload` json NOT NULL,
	`archivedBy` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `error_log_archives_id` PRIMARY KEY(`id`)
);
