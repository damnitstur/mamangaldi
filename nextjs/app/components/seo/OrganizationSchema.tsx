interface OrganizationSchemaProps {
  contactData?: {
    address?: string;
    email?: string;
    phone?: string;
  };
  socialMedia?: Array<{ name: string; url: string }>;
}

export default function OrganizationSchema({ contactData, socialMedia }: OrganizationSchemaProps) {
  // Default values
  const defaultAddress = 'Jogjogan, Kec. Cisarua, Kabupaten Bogor, Jawa Barat 16750, Indonesia';
  const defaultPhone = '+6285924104493';
  const defaultEmail = 'info@mamangaldi.com';

  // Extract address parts for structured data
  const fullAddress = contactData?.address || defaultAddress;
  const addressParts = {
    streetAddress: fullAddress.split(',')[0] || 'Jl. Air Terjun Puncak',
    addressLocality: 'Cisarua',
    addressRegion: 'Jawa Barat',
    postalCode: '16750',
    addressCountry: 'ID'
  };

  // Build social media links
  const socialLinks = socialMedia && socialMedia.length > 0
    ? socialMedia.map(s => s.url).filter(url => url && url.trim() !== '')
    : [];

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || '';
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Mamang Aldi',
    url: siteUrl,
    logo: `${siteUrl}/images/villas/elhafz-1/thumbnail.jpg`,
    description: 'Sewa villa nyaman di Puncak dengan harga terjangkau mulai 1 jutaan. Fasilitas lengkap, kolam renang pribadi, pemandangan indah untuk liburan keluarga Anda',
    email: contactData?.email || defaultEmail,
    telephone: contactData?.phone || defaultPhone,
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: contactData?.phone || defaultPhone,
      contactType: 'customer service',
      areaServed: 'ID',
      availableLanguage: ['Indonesian', 'English'],
      ...(contactData?.email && { email: contactData.email })
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: addressParts.streetAddress,
      addressLocality: addressParts.addressLocality,
      addressRegion: addressParts.addressRegion,
      postalCode: addressParts.postalCode,
      addressCountry: addressParts.addressCountry
    },
    sameAs: socialLinks
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
