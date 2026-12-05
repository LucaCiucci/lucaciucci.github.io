import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';

// RSS publication dates need a full date. Approximate a year or year-month as
// its first day; descriptive labels like "TBD" are left without a date.
function normalizeProjectDate(value?: string): string | undefined {
  const match = value?.match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/);
  if (!match) return undefined;
  return `${match[1]}-${match[2] ?? '01'}-${match[3] ?? '01'}`;
}

function projectDate(value?: string): Date | undefined {
  const normalized = normalizeProjectDate(value);
  if (!normalized) return undefined;
  const date = new Date(`${normalized}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === normalized ? date : undefined;
}

function imageMetadata(image: string | undefined, site: URL): string | undefined {
  if (!image) return undefined;
  // customData is XML, so escape URL characters that are special in attributes.
  const url = new URL(image, site).href.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return `<media:content url="${url}" medium="image"/><media:thumbnail url="${url}"/>`;
}

export async function GET(context: APIContext) {
  const [posts, projects] = await Promise.all([
    getCollection('blog_posts'),
    getCollection('projects'),
  ]);

  const items = [
    ...posts.map((post) => ({
      title: post.data.title,
      description: post.data.description ?? post.data.subtitle,
      pubDate: post.data.date,
      link: `/blog/${post.id}/`,
      categories: post.data.tags,
      customData: imageMetadata(post.data.image, context.site!),
    })),
    ...projects.map((project) => ({
      title: project.data.title,
      description: project.data.description,
      pubDate: projectDate(project.data.date),
      link: `/projects/${project.id}/`,
      categories: project.data.tags,
      customData: imageMetadata(project.data.image, context.site!),
    })),
  ].sort((a, b) => (b.pubDate?.getTime() ?? 0) - (a.pubDate?.getTime() ?? 0));

  return rss({
    title: "Luca Ciucci's Blog and Projects",
    description: 'Blog posts and projects about software, hardware, and other experiments.',
    site: context.site!,
    xmlns: { media: 'http://search.yahoo.com/mrss/' },
    items,
  });
}
