CREATE TABLE `async_jobs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`jobId` varchar(64) NOT NULL,
	`jobType` varchar(64) NOT NULL,
	`status` varchar(32) NOT NULL DEFAULT 'pending',
	`input` json,
	`result` json,
	`error` text,
	`progress` varchar(256),
	`userId` varchar(64),
	`startedAt` timestamp,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `async_jobs_id` PRIMARY KEY(`id`),
	CONSTRAINT `async_jobs_jobId_unique` UNIQUE(`jobId`)
);
