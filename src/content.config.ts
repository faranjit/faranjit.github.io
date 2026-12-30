import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { topics, type Topic } from './site';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    date: z.coerce.date(),
    topic: z.enum(Object.keys(topics) as [Topic, ...Topic[]]),
    draft: z.boolean().default(false),
    externalUrl: z.url().optional(),
    originalUrl: z.url().optional(),
  }),
});

export const collections = { posts };
