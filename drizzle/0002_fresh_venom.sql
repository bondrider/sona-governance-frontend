CREATE TABLE `bucket_list` (
	`id` int AUTO_INCREMENT NOT NULL,
	`externalId` varchar(64) NOT NULL,
	`title` varchar(500) NOT NULL,
	`description` text,
	`source` varchar(64) NOT NULL,
	`sourceName` varchar(128),
	`category` varchar(64) DEFAULT 'general',
	`priority` varchar(32) DEFAULT 'medium',
	`status` varchar(32) DEFAULT 'pending',
	`targetSprintId` varchar(16),
	`targetVersionId` int,
	`targetObjectiveId` varchar(64),
	`aiTriageResult` json,
	`votes` int DEFAULT 0,
	`tags` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdBy` varchar(64),
	CONSTRAINT `bucket_list_id` PRIMARY KEY(`id`),
	CONSTRAINT `bucket_list_externalId_unique` UNIQUE(`externalId`)
);
--> statement-breakpoint
CREATE TABLE `context_snapshots` (
	`id` int AUTO_INCREMENT NOT NULL,
	`snapshotType` varchar(64) NOT NULL,
	`label` varchar(256),
	`sprintStates` json,
	`objectiveStates` json,
	`versionStates` json,
	`bucketListCount` int DEFAULT 0,
	`documentCount` int DEFAULT 0,
	`healthScore` int,
	`driftIndicators` json,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`createdBy` varchar(64),
	CONSTRAINT `context_snapshots_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `documents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`externalId` varchar(64) NOT NULL,
	`title` varchar(500) NOT NULL,
	`description` text,
	`documentType` varchar(64) NOT NULL,
	`url` varchar(1024),
	`filePath` varchar(512),
	`status` varchar(32) DEFAULT 'current',
	`supersededBy` varchar(64),
	`versionTag` varchar(32),
	`relatedSprints` json,
	`tags` json,
	`aiSummary` text,
	`lastAnalyzedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdBy` varchar(64),
	CONSTRAINT `documents_id` PRIMARY KEY(`id`),
	CONSTRAINT `documents_externalId_unique` UNIQUE(`externalId`)
);
--> statement-breakpoint
CREATE TABLE `prompt_templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`externalId` varchar(64) NOT NULL,
	`name` varchar(256) NOT NULL,
	`description` text,
	`category` varchar(64) NOT NULL,
	`template` text NOT NULL,
	`variables` json,
	`isBuiltIn` int DEFAULT 0,
	`usageCount` int DEFAULT 0,
	`lastUsedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdBy` varchar(64),
	CONSTRAINT `prompt_templates_id` PRIMARY KEY(`id`),
	CONSTRAINT `prompt_templates_externalId_unique` UNIQUE(`externalId`)
);
--> statement-breakpoint
CREATE TABLE `versions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`versionTag` varchar(32) NOT NULL,
	`name` varchar(256) NOT NULL,
	`description` text,
	`status` varchar(32) DEFAULT 'planned',
	`releaseDate` varchar(32),
	`targetDate` varchar(32),
	`sprintIds` json,
	`dependencies` json,
	`features` json,
	`sortOrder` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdBy` varchar(64),
	CONSTRAINT `versions_id` PRIMARY KEY(`id`),
	CONSTRAINT `versions_versionTag_unique` UNIQUE(`versionTag`)
);
--> statement-breakpoint
ALTER TABLE `objectives` ADD `versionId` int;