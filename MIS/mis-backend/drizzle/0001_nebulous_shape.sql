CREATE TABLE "companies" (
	"id" serial PRIMARY KEY NOT NULL,
	"companyName" varchar(255) NOT NULL,
	"companyEmail" varchar(255) NOT NULL,
	"contactPerson" varchar(255) NOT NULL,
	"phone" varchar(50),
	"website" varchar(255),
	"industry" varchar(100),
	"address" text,
	"requirements" text,
	"additionalMessage" text,
	"status" varchar(50) DEFAULT 'Pending',
	"reviewedBy" integer,
	"reviewedAt" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now(),
	"updatedAt" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer,
	"userName" varchar(255),
	"role" varchar(50),
	"action" varchar(100) NOT NULL,
	"targetType" varchar(50) NOT NULL,
	"targetId" varchar(100),
	"description" text,
	"createdAt" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "circulars" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"date" date DEFAULT now(),
	"issuer" varchar(255),
	"reference_no" varchar(100),
	"link" varchar(500),
	"status" varchar(50) DEFAULT 'Active',
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'Sub Admin';--> statement-breakpoint
ALTER TABLE "students" ALTER COLUMN "degree" SET DATA TYPE varchar(50);--> statement-breakpoint
ALTER TABLE "students" ALTER COLUMN "degree" SET DEFAULT 'B.Tech';--> statement-breakpoint
ALTER TABLE "students" ALTER COLUMN "status" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "students" ALTER COLUMN "status" SET DEFAULT 'Eligible';--> statement-breakpoint
ALTER TABLE "drives" ALTER COLUMN "status" SET DEFAULT 'Active';--> statement-breakpoint
ALTER TABLE "internships" ALTER COLUMN "studentName" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "internships" ALTER COLUMN "regNo" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "internships" ALTER COLUMN "status" SET DEFAULT 'Active';--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "status" varchar(50) DEFAULT 'Pending';--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "department" varchar(100);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "phone" varchar(50);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "reviewedBy" integer;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "reviewedAt" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "academicYear" integer DEFAULT 4;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "researchPaper" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "whatsappOptIn" boolean DEFAULT true;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "bputPercentage" double precision;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "activeBacklogs" integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "historicalBacklogs" integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "pathway" varchar(100);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "gender" varchar(50);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "category" varchar(50);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "fatherName" varchar(255);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "sem1Sgpa" varchar(50);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "sem2Sgpa" varchar(50);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "sem3Sgpa" varchar(50);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "sem4Sgpa" varchar(50);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "sem5Sgpa" varchar(50);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "sem6Sgpa" varchar(50);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "sem7Sgpa" varchar(50);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "sem8Sgpa" varchar(50);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "degreeStatus" varchar(100);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "placementRiskStatus" varchar(100);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "ctcTier" varchar(100);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "baseFixedPay" double precision;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "offerLetterReleased" varchar(100);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "hostOrganisation" varchar(255);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "facultyEvaluator" varchar(255);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "mentor" varchar(255);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "specialization" varchar(255);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "gateQualified" varchar(100);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "certifications" text;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "internshipsCompleted" integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "thesisTopic" text;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "researchPublication" varchar(255);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "remarks" text;--> statement-breakpoint
ALTER TABLE "drives" ADD COLUMN "companyId" integer;--> statement-breakpoint
ALTER TABLE "drives" ADD COLUMN "jobTitle" varchar(255);--> statement-breakpoint
ALTER TABLE "drives" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "drives" ADD COLUMN "eligibility" text;--> statement-breakpoint
ALTER TABLE "drives" ADD COLUMN "qualification" varchar(100);--> statement-breakpoint
ALTER TABLE "drives" ADD COLUMN "branch" varchar(255);--> statement-breakpoint
ALTER TABLE "drives" ADD COLUMN "skills" text;--> statement-breakpoint
ALTER TABLE "drives" ADD COLUMN "experience" varchar(100);--> statement-breakpoint
ALTER TABLE "drives" ADD COLUMN "salaryPackage" varchar(100);--> statement-breakpoint
ALTER TABLE "drives" ADD COLUMN "location" varchar(255);--> statement-breakpoint
ALTER TABLE "drives" ADD COLUMN "workMode" varchar(50) DEFAULT 'On-Campus';--> statement-breakpoint
ALTER TABLE "drives" ADD COLUMN "openings" integer;--> statement-breakpoint
ALTER TABLE "drives" ADD COLUMN "applicationDeadline" date;--> statement-breakpoint
ALTER TABLE "drives" ADD COLUMN "contactInfo" text;--> statement-breakpoint
ALTER TABLE "internships" ADD COLUMN "companyId" integer;--> statement-breakpoint
ALTER TABLE "internships" ADD COLUMN "department" varchar(100);--> statement-breakpoint
ALTER TABLE "internships" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "internships" ADD COLUMN "eligibility" text;--> statement-breakpoint
ALTER TABLE "internships" ADD COLUMN "qualification" varchar(100);--> statement-breakpoint
ALTER TABLE "internships" ADD COLUMN "skills" text;--> statement-breakpoint
ALTER TABLE "internships" ADD COLUMN "duration" varchar(100);--> statement-breakpoint
ALTER TABLE "internships" ADD COLUMN "stipendText" varchar(100);--> statement-breakpoint
ALTER TABLE "internships" ADD COLUMN "location" varchar(255);--> statement-breakpoint
ALTER TABLE "internships" ADD COLUMN "workMode" varchar(50) DEFAULT 'On-site';--> statement-breakpoint
ALTER TABLE "internships" ADD COLUMN "applicationDeadline" date;--> statement-breakpoint
ALTER TABLE "internships" ADD COLUMN "contactInfo" text;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "senderId" integer;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "senderName" varchar(255);--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "senderRole" varchar(50);--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "recipients" text;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "reviewedBy" integer;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "reviewedAt" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "rejectionReason" text;