CREATE TABLE `daily_progress_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`date` varchar(10) NOT NULL,
	`completedTasks` int DEFAULT 0,
	`inProgressTasks` int DEFAULT 0,
	`blockedTasks` int DEFAULT 0,
	`totalTasks` int DEFAULT 0,
	`overallProgress` int DEFAULT 0,
	`overrideCount` int DEFAULT 0,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `daily_progress_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sprints_dynamic` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sprintId` varchar(16) NOT NULL,
	`name` varchar(256) NOT NULL,
	`focus` text,
	`productLine` varchar(32) NOT NULL,
	`horizon` varchar(32) NOT NULL,
	`priority` varchar(32) DEFAULT 'medium',
	`status` varchar(32) DEFAULT 'planned',
	`startDate` varchar(32),
	`endDate` varchar(32),
	`progress` int DEFAULT 0,
	`gapsResolved` json,
	`dependencies` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdBy` varchar(64),
	CONSTRAINT `sprints_dynamic_id` PRIMARY KEY(`id`),
	CONSTRAINT `sprints_dynamic_sprintId_unique` UNIQUE(`sprintId`)
);
--> statement-breakpoint
CREATE TABLE `tasks_dynamic` (
	`id` int AUTO_INCREMENT NOT NULL,
	`taskId` varchar(32) NOT NULL,
	`sprintId` varchar(16) NOT NULL,
	`title` varchar(500) NOT NULL,
	`status` varchar(32) DEFAULT 'pending',
	`assignee` varchar(128),
	`source` varchar(128),
	`description` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdBy` varchar(64),
	CONSTRAINT `tasks_dynamic_id` PRIMARY KEY(`id`),
	CONSTRAINT `tasks_dynamic_taskId_unique` UNIQUE(`taskId`)
);
