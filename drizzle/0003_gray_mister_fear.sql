CREATE TABLE `task_status_overrides` (
	`id` int AUTO_INCREMENT NOT NULL,
	`taskId` varchar(32) NOT NULL,
	`sprintId` varchar(16) NOT NULL,
	`status` varchar(32) NOT NULL,
	`previousStatus` varchar(32),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`updatedBy` varchar(64),
	CONSTRAINT `task_status_overrides_id` PRIMARY KEY(`id`),
	CONSTRAINT `task_status_overrides_taskId_unique` UNIQUE(`taskId`)
);
