CREATE TABLE `analytics_daily` (
	`day` text NOT NULL,
	`page` text NOT NULL,
	`language` text NOT NULL,
	`site` text NOT NULL,
	`views` integer DEFAULT 0 NOT NULL,
	`first_seen` text NOT NULL,
	`last_seen` text NOT NULL,
	PRIMARY KEY(`day`, `page`, `language`, `site`)
);
--> statement-breakpoint
CREATE TABLE `analytics_receipts` (
	`id` text PRIMARY KEY NOT NULL,
	`received_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `analytics_receipts_received_at_idx` ON `analytics_receipts` (`received_at`);