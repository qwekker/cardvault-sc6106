CREATE TABLE `chain_indexes` (
	`scope` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `chain_sales` (
	`id` text PRIMARY KEY NOT NULL,
	`scope` text NOT NULL,
	`block` integer NOT NULL,
	`payload` text NOT NULL
);
