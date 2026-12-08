CREATE TABLE "property_reviews" (
	"id" serial PRIMARY KEY NOT NULL,
	"property_id" integer NOT NULL,
	"author_name" varchar(255) NOT NULL,
	"author_photo_url" text,
	"rating" integer DEFAULT 5 NOT NULL,
	"review_text" text,
	"review_date" varchar(100),
	"published_at_date" timestamp with time zone,
	"review_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "property_reviews" ADD CONSTRAINT "property_reviews_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE cascade ON UPDATE no action;