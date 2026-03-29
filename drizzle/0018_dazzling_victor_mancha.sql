CREATE TABLE `parent_child_bindings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`parentId` int NOT NULL,
	`childId` int NOT NULL,
	`status` enum('pending','active','revoked') NOT NULL DEFAULT 'pending',
	`bindMethod` varchar(32) NOT NULL DEFAULT 'invite_code',
	`label` varchar(64),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `parent_child_bindings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `parent_tasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`parentId` int NOT NULL,
	`childId` int NOT NULL,
	`title` varchar(256) NOT NULL,
	`description` text,
	`subject` varchar(64),
	`difficulty` enum('easy','medium','hard') NOT NULL DEFAULT 'medium',
	`taskType` enum('homework','reading','review','practice','custom') NOT NULL DEFAULT 'homework',
	`deadline` timestamp,
	`expectedMinutes` int DEFAULT 60,
	`xpReward` int NOT NULL DEFAULT 50,
	`status` enum('pending','in_progress','completed','overdue','cancelled') NOT NULL DEFAULT 'pending',
	`imageUrls` json,
	`ocrText` text,
	`parsedItems` json,
	`completionNotes` text,
	`answerImageUrls` json,
	`bearFeedback` text,
	`linkedConversationId` int,
	`actualMinutes` int,
	`startedAt` timestamp,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `parent_tasks_id` PRIMARY KEY(`id`)
);
