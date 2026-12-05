import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';

// Project dates also contain partial dates and labels such as "TBD". Only
// publish a pubDate when the project has an unambiguous calendar date.
function projectDate(value?: string): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : undefined;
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
    })),
    ...projects.map((project) => ({
      title: project.data.title,
      description: project.data.description,
      pubDate: projectDate(project.data.date),
      link: `/projects/${project.id}/`,
      categories: project.data.tags,
    })),
  ].sort((a, b) => (b.pubDate?.getTime() ?? 0) - (a.pubDate?.getTime() ?? 0));

  return rss({
    title: "Luca Ciucci's Blog and Projects",
    description: 'Blog posts and projects about software, hardware, and other experiments.',
    site: context.site!,
    items,
  });
}
