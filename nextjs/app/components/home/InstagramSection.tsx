import instagramData from '@/app/data/instagramEmbed.json';

interface InstagramPost {
  postId: string;
  embedUrl: string;
}

export default function InstagramSection() {
  const posts = instagramData as InstagramPost[];

  return (
    <section className="w-full py-6 md:py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-center justify-items-center">
        {posts.map((post) => (
          <div
            key={post.postId}
            className="w-full max-w-[340px] rounded-2xl overflow-hidden bg-muted/10 border border-border/50 shadow-xs"
            style={{
              contentVisibility: 'auto',
              containIntrinsicSize: '340px 520px',
              contain: 'content',
            }}
          >
            <iframe
              src={post.embedUrl}
              title={`Instagram Reel ${post.postId}`}
              className="w-full h-[480px] sm:h-[520px] border-0"
              scrolling="no"
              allow="encrypted-media"
              loading="lazy"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
