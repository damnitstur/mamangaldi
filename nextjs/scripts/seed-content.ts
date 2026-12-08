import { PrismaClient } from '@prisma/client';
import idMessages from '../messages/id.json';
import ukMessages from '../messages/uk.json';
import usMessages from '../messages/us.json';

const prisma = new PrismaClient();

const locales = ['id', 'uk', 'us'];
const messages: { [key: string]: any } = {
  id: idMessages,
  uk: ukMessages,
  us: usMessages,
};

async function main() {
  console.log('Seeding content data for all locales...');

  for (const locale of locales) {
    console.log(`\nSeeding for locale: ${locale.toUpperCase()}`);
    const homepage = messages[locale].homepage;

    // 1. Hero Section
    const heroData = [
      { key: 'brandName', value: homepage.hero.brandName, type: 'text' },
      { key: 'tagline', value: homepage.hero.tagline, type: 'text' },
      { key: 'description', value: homepage.hero.description, type: 'textarea' },
      { key: 'villasButtonText', value: homepage.hero.buttons.villas.text, type: 'text' },
      { key: 'villasButtonHref', value: homepage.hero.buttons.villas.href, type: 'text' },
      { key: 'calendarButtonText', value: homepage.hero.buttons.calendar.text, type: 'text' },
      { key: 'calendarButtonHref', value: homepage.hero.buttons.calendar.href, type: 'text' },
    ];
    await seedSection('hero', heroData, locale);

    // 2. Villa Section
    const villaSectionData = [
        { key: 'headline', value: homepage.villaSection.headline, type: 'text' },
        { key: 'showFilters', value: String(homepage.villaSection.showFilters), type: 'boolean' },
        { key: 'useApiListing', value: String(homepage.villaSection.useApiListing), type: 'boolean' },
    ];
    await seedSection('villa', villaSectionData, locale);

    // 3. Availability Section
    const availabilityData = [
        { key: 'headline', value: homepage.availabilitySection.headline, type: 'text' },
        { key: 'description', value: homepage.availabilitySection.description, type: 'textarea' },
        { key: 'searchButton', value: homepage.availabilitySection.searchButton, type: 'text' },
    ];
    await seedSection('availability', availabilityData, locale);

    // 4. Discount Section
    const discountData = [
        { key: 'headline', value: homepage.discountSection.headline, type: 'text' },
        { key: 'description', value: homepage.discountSection.description, type: 'textarea' },
    ];
    await seedSection('discount', discountData, locale);

    // 5. Features Section
    const featuresData = [
      { key: 'headline', value: homepage.features.headline, type: 'text' },
      { key: 'items', value: JSON.stringify(homepage.features.items), type: 'json' },
    ];
    await seedSection('features', featuresData, locale);

    // 6. FAQ Section
    const faqData = [
      { key: 'headline', value: homepage.faq.headline, type: 'text' },
      { key: 'items', value: JSON.stringify(homepage.faq.items), type: 'json' },
    ];
    await seedSection('faq', faqData, locale);

    // 7. About Us / Contact Section
    const aboutUs = homepage.aboutUs;
    const contactData = [
      { key: 'headline', value: aboutUs.headline, type: 'text' },
      { key: 'brandName', value: aboutUs.brandName, type: 'text' },
      { key: 'tagline', value: aboutUs.tagline, type: 'text' },
      { key: 'description', value: aboutUs.description, type: 'textarea' },
      { key: 'address', value: aboutUs.contact.office.address, type: 'text' },
      { key: 'email', value: aboutUs.contact.office.email, type: 'text' },
      { key: 'phone', value: aboutUs.contact.office.phone, type: 'text' },
      { key: 'weekdays', value: aboutUs.contact.workingHours.weekdays, type: 'text' },
      { key: 'weekend', value: aboutUs.contact.workingHours.weekend, type: 'text' },
      { key: 'socialMedia', value: JSON.stringify(aboutUs.contact.socialMedia), type: 'json' },
      { key: 'bookingAdmins', value: JSON.stringify(aboutUs.contact.bookingAdmins), type: 'json' },
    ];
    await seedSection('contact', contactData, locale);
  }

  console.log('\nContent seeding completed successfully for all locales!');
}

async function seedSection(section: string, data: { key: string; value: string; type: string }[], locale: string) {
  for (const item of data) {
    await prisma.contents.upsert({
      where: {
        section_key_locale: {
          section,
          key: item.key,
          locale,
        },
      },
      update: {
        value: item.value,
        type: item.type,
        updatedAt: new Date(),
      },
      create: {
        section,
        key: item.key,
        locale,
        value: item.value,
        type: item.type,
      },
    });
  }
  console.log(`  ✅ Seeded ${section} section for ${locale.toUpperCase()}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });