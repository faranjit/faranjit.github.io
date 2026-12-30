import rss from '@astrojs/rss';
import { getPosts, postUrl } from '../posts';
import { site, topics } from '../site';

export async function GET() {
  const posts = await getPosts();
  return rss({
    title: site.name,
    description: site.intro,
    site: site.url,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.summary,
      pubDate: post.data.date,
      link: postUrl(post),
      categories: [topics[post.data.topic].label],
    })),
  });
}
