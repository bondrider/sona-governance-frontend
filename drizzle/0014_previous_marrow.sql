CREATE TABLE `prompt_evolution_versions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`templateId` varchar(64) NOT NULL,
	`version` int NOT NULL DEFAULT 1,
	`content` text NOT NULL,
	`active` int NOT NULL DEFAULT 1,
	`parentVersion` int,
	`evolutionReason` text,
	`metrics` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `prompt_evolution_versions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `prompt_feedback` (
	`id` int AUTO_INCREMENT NOT NULL,
	`templateId` varchar(64) NOT NULL,
	`promptVersionId` int NOT NULL,
	`suggestionId` varchar(64) NOT NULL,
	`outcome` varchar(32) NOT NULL,
	`originalTitle` varchar(500),
	`modifiedTitle` varchar(500),
	`moscowPriority` varchar(32),
	`userNotes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`createdBy` varchar(64),
	CONSTRAINT `prompt_feedback_id` PRIMARY KEY(`id`)
);
