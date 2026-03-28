CREATE TABLE `bear_moods` (
	`id` int AUTO_INCREMENT NOT NULL,
	`bearId` int NOT NULL,
	`userId` int NOT NULL,
	`mood` enum('happy','studying','sleeping','hungry','playing','thinking','excited','tired') NOT NULL DEFAULT 'happy',
	`hunger` int NOT NULL DEFAULT 80,
	`energy` int NOT NULL DEFAULT 80,
	`happiness` int NOT NULL DEFAULT 80,
	`cleanliness` int NOT NULL DEFAULT 80,
	`lastFedAt` timestamp NOT NULL DEFAULT (now()),
	`lastPlayedAt` timestamp NOT NULL DEFAULT (now()),
	`lastSleptAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `bear_moods_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `blog_likes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`postId` int NOT NULL,
	`userId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `blog_likes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `blog_posts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(256) NOT NULL,
	`content` text NOT NULL,
	`summary` varchar(512),
	`coverUrl` varchar(1024),
	`category` enum('note','daily','bear_story','study_tips') NOT NULL DEFAULT 'note',
	`tags` varchar(512),
	`status` enum('draft','published') NOT NULL DEFAULT 'draft',
	`viewCount` int NOT NULL DEFAULT 0,
	`likeCount` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `blog_posts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `daily_usage_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`usageDate` date NOT NULL,
	`featureType` enum('classroom','exam','chat','course') NOT NULL,
	`usageCount` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `daily_usage_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `role_quotas` (
	`id` int AUTO_INCREMENT NOT NULL,
	`role` enum('junior','intermediate','senior','admin') NOT NULL,
	`dailyClassroomLimit` int NOT NULL DEFAULT 0,
	`dailyExamLimit` int NOT NULL DEFAULT 0,
	`dailyChatLimit` int NOT NULL DEFAULT -1,
	`dailyCourseLimit` int NOT NULL DEFAULT 0,
	`description` varchar(256),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `role_quotas_id` PRIMARY KEY(`id`),
	CONSTRAINT `role_quotas_role_unique` UNIQUE(`role`)
);
--> statement-breakpoint
ALTER TABLE `bears` MODIFY COLUMN `bearType` enum('grizzly','panda','polar','honey','redPanda','sun','raccoon','moon') NOT NULL;--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('user','admin','junior','intermediate','senior') NOT NULL DEFAULT 'junior';--> statement-breakpoint
ALTER TABLE `users` ADD `displayId` varchar(16) NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `lastActiveAt` timestamp DEFAULT (now());--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_displayId_unique` UNIQUE(`displayId`);