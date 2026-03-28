CREATE TABLE `daily_care_actions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`bearId` int NOT NULL,
	`actionDate` varchar(10) NOT NULL,
	`actionType` enum('feed','play','sleep','clean') NOT NULL,
	`expAwarded` int NOT NULL DEFAULT 3,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `daily_care_actions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `daily_chat_exp_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`bearId` int NOT NULL,
	`chatDate` varchar(10) NOT NULL,
	`totalExpToday` int NOT NULL DEFAULT 0,
	`messageCount` int NOT NULL DEFAULT 0,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `daily_chat_exp_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `daily_checkins` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`checkinDate` varchar(10) NOT NULL,
	`expAwarded` int NOT NULL DEFAULT 5,
	`streakCount` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `daily_checkins_id` PRIMARY KEY(`id`)
);
