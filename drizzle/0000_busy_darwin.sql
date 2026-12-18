CREATE TABLE `issue_tags` (
	`issue_id` text NOT NULL,
	`tag_id` text NOT NULL,
	PRIMARY KEY(`issue_id`, `tag_id`),
	FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `issue_tags_tag_id_idx` ON `issue_tags` (`tag_id`);--> statement-breakpoint
CREATE TABLE `issues` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`parent_id` text,
	`state` text DEFAULT 'backlog' NOT NULL,
	FOREIGN KEY (`parent_id`) REFERENCES `issues`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "issues_state_check" CHECK("issues"."state" in ('backlog', 'in_progress', 'done', 'never_mind'))
);
--> statement-breakpoint
CREATE INDEX `issues_parent_id_idx` ON `issues` (`parent_id`);--> statement-breakpoint
CREATE TABLE `tags` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tags_title_unique` ON `tags` ("title" collate nocase);