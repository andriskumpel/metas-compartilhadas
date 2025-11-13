ALTER TABLE `challenges` ADD `shareToken` varchar(64);--> statement-breakpoint
ALTER TABLE `challenges` ADD `isPublic` enum('true','false') DEFAULT 'false' NOT NULL;--> statement-breakpoint
ALTER TABLE `challenges` ADD CONSTRAINT `challenges_shareToken_unique` UNIQUE(`shareToken`);