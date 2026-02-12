CREATE TABLE `ai_insights_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`analysisType` varchar(64) NOT NULL,
	`healthScore` int,
	`riskLevel` varchar(32),
	`insightsCount` int DEFAULT 0,
	`newTasksProposed` int DEFAULT 0,
	`payload` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`createdBy` varchar(64),
	CONSTRAINT `ai_insights_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `objectives` (
	`id` int AUTO_INCREMENT NOT NULL,
	`externalId` varchar(64) NOT NULL,
	`title` varchar(500) NOT NULL,
	`description` text,
	`category` varchar(64) NOT NULL,
	`priority` varchar(32) DEFAULT 'medium',
	`isUserDefined` int DEFAULT 1,
	`alignedSprints` json,
	`completionEstimate` int DEFAULT 0,
	`gaps` json,
	`status` varchar(32) DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdBy` varchar(64),
	CONSTRAINT `objectives_id` PRIMARY KEY(`id`),
	CONSTRAINT `objectives_externalId_unique` UNIQUE(`externalId`)
);
