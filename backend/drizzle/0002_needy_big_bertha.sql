CREATE TABLE "invoice_billings" (
	"id" serial PRIMARY KEY NOT NULL,
	"uuid" varchar(36) NOT NULL,
	"invoice_id" integer NOT NULL,
	"label" varchar(255) NOT NULL,
	"billing_type" varchar(50) DEFAULT 'standard' NOT NULL,
	"amount" numeric(15, 2) NOT NULL,
	"due_date" date,
	"status" varchar(30) DEFAULT 'unpaid' NOT NULL,
	"payment_method_mode" varchar(30) DEFAULT 'both' NOT NULL,
	"payment_url" varchar(500),
	"issued_at" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"created_by" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invoice_billings_uuid_unique" UNIQUE("uuid")
);
--> statement-breakpoint
CREATE TABLE "invoice_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"invoice_id" integer NOT NULL,
	"date" date,
	"label" varchar(255) NOT NULL,
	"qty" integer DEFAULT 1 NOT NULL,
	"price" numeric(15, 2) DEFAULT '0' NOT NULL,
	"total" numeric(15, 2) DEFAULT '0' NOT NULL,
	"note" text,
	"category" varchar(50) DEFAULT 'accommodation' NOT NULL,
	"item_type" varchar(50),
	"payment_type" varchar(20),
	"payment_sequence" integer,
	"is_payment" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" serial PRIMARY KEY NOT NULL,
	"invoice_no" varchar(50) NOT NULL,
	"booking_code" varchar(50),
	"property_id" integer NOT NULL,
	"customer_name" varchar(255) NOT NULL,
	"customer_phone" varchar(50) NOT NULL,
	"customer_email" varchar(255),
	"guest_name" varchar(255),
	"villa_name" varchar(255) NOT NULL,
	"villa_address" text,
	"sub_total" numeric(15, 2) DEFAULT '0' NOT NULL,
	"other_fees" numeric(15, 2) DEFAULT '0' NOT NULL,
	"total_price" numeric(15, 2) DEFAULT '0' NOT NULL,
	"dp_amount" numeric(15, 2) DEFAULT '0' NOT NULL,
	"paid_amount" numeric(15, 2) DEFAULT '0' NOT NULL,
	"due_amount" numeric(15, 2) DEFAULT '0' NOT NULL,
	"invoice_total" numeric(15, 2) DEFAULT '0' NOT NULL,
	"deposit_total" numeric(15, 2) DEFAULT '0' NOT NULL,
	"grand_total_due" numeric(15, 2) DEFAULT '0' NOT NULL,
	"checkin_date" date,
	"checkout_date" date,
	"pax" integer,
	"daily_pricing" jsonb,
	"special_price_dates" jsonb,
	"line_items" jsonb,
	"custom_weekday_price" numeric(15, 2),
	"custom_friday_price" numeric(15, 2),
	"custom_weekend_price" numeric(15, 2),
	"payment_method" varchar(50),
	"payment_expires_at" timestamp with time zone,
	"status" varchar(30) DEFAULT 'unpaid' NOT NULL,
	"lifecycle_status" varchar(20) DEFAULT 'draft' NOT NULL,
	"is_paid" boolean DEFAULT false NOT NULL,
	"issued_at" timestamp with time zone,
	"issued_by" integer,
	"voided_at" timestamp with time zone,
	"voided_by" integer,
	"void_reason" text,
	"closed_at" timestamp with time zone,
	"closed_by" integer,
	"admin_notes" text,
	"email_sent_at" timestamp with time zone,
	"email_sent_to" varchar(255),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invoices_invoice_no_unique" UNIQUE("invoice_no")
);
--> statement-breakpoint
CREATE TABLE "property_faqs" (
	"id" serial PRIMARY KEY NOT NULL,
	"property_id" integer NOT NULL,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "property_google_calendars" (
	"id" serial PRIMARY KEY NOT NULL,
	"property_id" integer NOT NULL,
	"google_account_email" varchar(255),
	"calendar_id" varchar(255) DEFAULT 'primary' NOT NULL,
	"calendar_name" varchar(255) DEFAULT 'Primary Calendar',
	"access_token" text,
	"refresh_token" text,
	"token_expires_at" timestamp with time zone,
	"sync_token" varchar(500),
	"channel_id" varchar(255),
	"resource_id" varchar(255),
	"channel_expiration" timestamp with time zone,
	"is_active" boolean DEFAULT true NOT NULL,
	"api_client_id" varchar(255),
	"api_client_secret" text,
	"last_synced_at" timestamp with time zone,
	"last_sync_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "property_google_calendars_property_id_unique" UNIQUE("property_id")
);
--> statement-breakpoint
CREATE TABLE "property_ota_channels" (
	"id" serial PRIMARY KEY NOT NULL,
	"property_id" integer NOT NULL,
	"channel" varchar(50) NOT NULL,
	"channel_name" varchar(100) DEFAULT 'Airbnb' NOT NULL,
	"listing_url" varchar(500),
	"ical_url" varchar(1000),
	"sync_enabled" boolean DEFAULT true NOT NULL,
	"sync_status" varchar(30) DEFAULT 'idle' NOT NULL,
	"last_synced_at" timestamp with time zone,
	"last_sync_error" text,
	"api_config" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_tasks" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"task_type" varchar(50) DEFAULT 'villa_data_completion' NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"property_ids" jsonb NOT NULL,
	"current_property_index" integer DEFAULT 0 NOT NULL,
	"current_step" integer DEFAULT 1 NOT NULL,
	"draft_answers" jsonb DEFAULT '{}'::jsonb,
	"is_completed" boolean DEFAULT false NOT NULL,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "google_event_id" varchar(255);--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "timezone" varchar(50) DEFAULT 'Asia/Jakarta' NOT NULL;--> statement-breakpoint
ALTER TABLE "property_beds" ADD COLUMN "size" varchar(50);--> statement-breakpoint
ALTER TABLE "property_details" ADD COLUMN "custom_amenities" jsonb;--> statement-breakpoint
ALTER TABLE "property_locations" ADD COLUMN "gmaps" text;--> statement-breakpoint
ALTER TABLE "property_locations" ADD COLUMN "parking_cars" integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE "property_locations" ADD COLUMN "parking_motorcycles" integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE "property_pricing" ADD COLUMN "discounts" jsonb;--> statement-breakpoint
ALTER TABLE "property_specs" ADD COLUMN "pool_type" varchar(50) DEFAULT 'none';--> statement-breakpoint
ALTER TABLE "property_specs" ADD COLUMN "pool_rules" text;--> statement-breakpoint
ALTER TABLE "property_specs" ADD COLUMN "floaties_included" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "property_specs" ADD COLUMN "floaties_is_free" boolean DEFAULT true;--> statement-breakpoint
ALTER TABLE "property_specs" ADD COLUMN "floaties_fee" numeric(12, 2) DEFAULT '0';--> statement-breakpoint
ALTER TABLE "property_unavailable_dates" ADD COLUMN "notes" text;--> statement-breakpoint
ALTER TABLE "property_unavailable_dates" ADD COLUMN "google_event_id" varchar(255);--> statement-breakpoint
ALTER TABLE "invoice_billings" ADD CONSTRAINT "invoice_billings_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_billings" ADD CONSTRAINT "invoice_billings_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_items" ADD CONSTRAINT "invoice_items_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_issued_by_users_id_fk" FOREIGN KEY ("issued_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_voided_by_users_id_fk" FOREIGN KEY ("voided_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_closed_by_users_id_fk" FOREIGN KEY ("closed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_faqs" ADD CONSTRAINT "property_faqs_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_google_calendars" ADD CONSTRAINT "property_google_calendars_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_ota_channels" ADD CONSTRAINT "property_ota_channels_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_tasks" ADD CONSTRAINT "user_tasks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;