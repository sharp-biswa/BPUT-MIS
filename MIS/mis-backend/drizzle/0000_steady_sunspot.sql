CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"email" varchar(255) NOT NULL,
	"password" varchar(255) NOT NULL,
	"role" varchar(50) DEFAULT 'Placement Officer',
	"createdAt" timestamp with time zone DEFAULT now(),
	"updatedAt" timestamp with time zone DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "students" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"regNo" varchar(50) NOT NULL,
	"branch" varchar(50) NOT NULL,
	"degree" varchar(20) DEFAULT 'BTech',
	"batch" integer,
	"dob" varchar(255),
	"mobile" varchar(255),
	"email" varchar(255),
	"tenthPercent" double precision,
	"twelfthPercent" double precision,
	"diplomaPercent" double precision,
	"cgpa" double precision,
	"yearGap" integer DEFAULT 0,
	"backlogs" integer DEFAULT 0,
	"status" varchar(50) DEFAULT 'Eligible',
	"skills" text,
	"trainingAttended" text,
	"selectedCompany" varchar(255),
	"offeredCTC" double precision,
	"jobRole" varchar(255),
	"offerDate" date,
	"companiesApplied" text,
	"createdAt" timestamp with time zone DEFAULT now(),
	"updatedAt" timestamp with time zone DEFAULT now(),
	CONSTRAINT "students_regNo_unique" UNIQUE("regNo")
);
--> statement-breakpoint
CREATE TABLE "drives" (
	"id" serial PRIMARY KEY NOT NULL,
	"company" varchar(255) NOT NULL,
	"driveDate" date,
	"ctc" double precision,
	"mode" varchar(50) DEFAULT 'On-Campus',
	"status" varchar(50) DEFAULT 'Upcoming',
	"eligibleBranches" varchar(255),
	"minCgpa" double precision,
	"notes" text,
	"createdAt" timestamp with time zone DEFAULT now(),
	"updatedAt" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "internships" (
	"id" serial PRIMARY KEY NOT NULL,
	"studentName" varchar(255) NOT NULL,
	"regNo" varchar(50) NOT NULL,
	"branch" varchar(50),
	"company" varchar(255) NOT NULL,
	"startDate" date,
	"endDate" date,
	"type" varchar(50) DEFAULT 'Paid',
	"stipend" double precision DEFAULT 0,
	"status" varchar(50) DEFAULT 'Upcoming',
	"role" varchar(255),
	"mentor" varchar(255),
	"createdAt" timestamp with time zone DEFAULT now(),
	"updatedAt" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "training_programs" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"trainer" varchar(255),
	"startDate" date,
	"endDate" date,
	"enrolled" integer DEFAULT 0,
	"completed" integer DEFAULT 0,
	"eligibleBranches" varchar(255) DEFAULT 'All',
	"mode" varchar(50) DEFAULT 'Offline',
	"createdAt" timestamp with time zone DEFAULT now(),
	"updatedAt" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"channel" varchar(20) NOT NULL,
	"subject" varchar(255),
	"body" text NOT NULL,
	"recipientCount" integer DEFAULT 0,
	"successCount" integer DEFAULT 0,
	"failCount" integer DEFAULT 0,
	"status" varchar(50) DEFAULT 'Pending',
	"createdAt" timestamp with time zone DEFAULT now(),
	"updatedAt" timestamp with time zone DEFAULT now()
);
