ALTER TABLE "invoices" ADD COLUMN "bank_name" varchar(100);--> statement-breakpoint
ALTER TABLE "invoices" ADD COLUMN "bank_account_number" varchar(50);--> statement-breakpoint
ALTER TABLE "invoices" ADD COLUMN "bank_account_name" varchar(255);--> statement-breakpoint
ALTER TABLE "property_operations" ADD COLUMN "bank_name" varchar(100) DEFAULT 'BCA' NOT NULL;--> statement-breakpoint
ALTER TABLE "property_operations" ADD COLUMN "bank_account_number" varchar(50) DEFAULT '7475279271' NOT NULL;--> statement-breakpoint
ALTER TABLE "property_operations" ADD COLUMN "bank_account_name" varchar(255) DEFAULT 'SAYIDA AL GINA' NOT NULL;