#!/usr/bin/env node
/**
 * Seed default blog posts into the landing CMS database.
 * Run: node scripts/seed-blog-posts.js
 */
const path = require('path');
const fs = require('fs');

const envLocal = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envLocal)) {
  for (const line of fs.readFileSync(envLocal, 'utf8').split('\n')) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m && !process.env[m[1].trim()]) {
      process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '');
    }
  }
}

const { PrismaClient } = require('../src/generated/prisma');
const { DEMO_BLOG_POSTS } = require('../src/lib/demo-blog-posts.js');
const { DEMO_BLOG_POSTS_MK } = require('../src/lib/demo-blog-posts-mk.js');

async function main() {
  const prisma = new PrismaClient();
  try {
    const count = await prisma.blogPost.count({ where: { published: true } });
    if (count > 0) {
      console.log(`✓ Blog already has ${count} published post(s) — skipping seed`);
      return;
    }

    const now = Date.now();
    for (const post of DEMO_BLOG_POSTS) {
      const mk = DEMO_BLOG_POSTS_MK[post.slug];
      const publishedAt = new Date(now - post.daysAgo * 24 * 60 * 60 * 1000);
      await prisma.blogPost.upsert({
        where: { slug: post.slug },
        create: {
          slug: post.slug,
          title: post.title,
          excerpt: post.excerpt,
          content: post.content.trim(),
          coverGradient: post.coverGradient,
          category: post.category,
          readTime: post.readTime,
          featured: post.featured,
          published: true,
          publishedAt,
          titleMk: mk?.title ?? null,
          excerptMk: mk?.excerpt ?? null,
          contentMk: mk?.content?.trim() ?? null,
          categoryMk: mk?.category ?? null,
          readTimeMk: mk?.readTime ?? null,
        },
        update: {
          titleMk: mk?.title ?? null,
          excerptMk: mk?.excerpt ?? null,
          contentMk: mk?.content?.trim() ?? null,
          categoryMk: mk?.category ?? null,
          readTimeMk: mk?.readTime ?? null,
        },
      });
    }
    console.log(`✓ Seeded ${DEMO_BLOG_POSTS.length} demo blog posts (EN + MK)`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('✗ Blog seed failed:', err.message);
  process.exit(1);
});
