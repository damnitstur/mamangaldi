
export default function StructuredData() {
     const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || '';
     const organizationSchema = {
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: 'Mamang Aldi',
          url: siteUrl,
          logo: `${siteUrl}/images/villas/elhafz-1/thumbnail.jpg`,
          description: 'Sewa villa nyaman di Puncak dengan harga terjangkau mulai 1 jutaan',
          address: {
               '@type': 'PostalAddress',
               addressRegion: 'Jawa Barat',
               addressCountry: 'ID',
          },
          sameAs: [],
     };

     const websiteSchema = {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Mamang Aldi',
          url: siteUrl,
          potentialAction: {
               '@type': 'SearchAction',
               target: {
                    '@type': 'EntryPoint',
                    urlTemplate: `${siteUrl}/villas?search={search_term_string}`,
               },
               'query-input': 'required name=search_term_string',
          },
     };

     return (
          <>
               <script
                    id="organization-schema"
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                         __html: JSON.stringify(organizationSchema),
                    }}
               />
               <script
                    id="website-schema"
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                         __html: JSON.stringify(websiteSchema),
                    }}
               />
          </>
     );
}