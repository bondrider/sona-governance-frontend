CREATE TABLE `version_snapshots` (
	`id` int AUTO_INCREMENT NOT NULL,
	`versionTag` varchar(32) NOT NULL,
	`label` varchar(256),
	`sprintStates` json,
	`taskStates` json,
	`gapStates` json,
	`kpis` json,
	`bucketListCount` int DEFAULT 0,
	`documentCount` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`createdBy` varchar(64),
	CONSTRAINT `version_snapshots_id` PRIMARY KEY(`id`)
);
