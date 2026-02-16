CREATE TABLE `sprint_approvals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sprintId` varchar(32) NOT NULL,
	`approvedBy` varchar(128) NOT NULL,
	`approvedByUserId` int,
	`approvedAt` timestamp NOT NULL DEFAULT (now()),
	`notes` text,
	`auditData` text,
	`sprintStatus` varchar(32),
	`sprintProgress` int,
	`totalTasks` int,
	`completedTasks` int,
	CONSTRAINT `sprint_approvals_id` PRIMARY KEY(`id`)
);
