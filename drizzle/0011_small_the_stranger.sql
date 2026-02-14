ALTER TABLE `error_logs` ADD `source` enum('manual','frontend-crash','frontend-unhandled','frontend-promise','trpc-query','trpc-mutation','server-middleware','server-cron') DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE `error_logs` ADD `component` varchar(255);--> statement-breakpoint
ALTER TABLE `error_logs` ADD `pageUrl` text;--> statement-breakpoint
ALTER TABLE `error_logs` ADD `userAgent` text;--> statement-breakpoint
ALTER TABLE `error_logs` ADD `metadata` text;