CREATE TABLE `uat_definitions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sprintId` varchar(32) NOT NULL,
	`taskId` varchar(64),
	`title` varchar(256) NOT NULL,
	`description` text,
	`expectedResult` text,
	`steps` text,
	`priority` varchar(16) DEFAULT 'medium',
	`status` varchar(16) DEFAULT 'pending',
	`sortOrder` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()),
	`createdBy` varchar(64),
	CONSTRAINT `uat_definitions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `uat_submissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`uatId` int NOT NULL,
	`sprintId` varchar(32) NOT NULL,
	`verdict` varchar(16) NOT NULL,
	`feedback` text,
	`attachments` text,
	`pastedContent` text,
	`aiAnalysis` text,
	`resolutionPrompt` text,
	`aiConfidence` int,
	`submittedBy` varchar(128),
	`submittedByUserId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `uat_submissions_id` PRIMARY KEY(`id`)
);
