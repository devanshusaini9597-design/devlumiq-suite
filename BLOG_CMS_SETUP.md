# Dynamic Blog CMS — Setup Guide

Replaces the hardcoded 6-post static blog with a fully dynamic
DB-backed CMS with admin panel at `/admin/blog`.

---

## What's included

- `/blog` — dynamic listing page (published posts, featured section)
- `/blog/[slug]` — dynamic post page (full HTML content)
- `/admin/login` — password-protected admin login
- `/admin/blog` — post list with publish/unpublish/feature/delete
- `/admin/blog/new` — create post with live card preview
- `/admin/blog/[id]` — edit existing post
- `/api/blog` — public API (published posts)
- `/api/blog/[slug]` — public API (single post)
- `/api/admin/blog` — admin CRUD API
- `/api/admin/auth` — session management

---

## New dependencies to add to landing `package.json`

```bash
cd /path/to/workflow-suite  # root — the landing site
npm install @prisma/client
npm install --save-dev prisma
```

---

## Files to add/replace

| File | Action |
|------|--------|
| `prisma/schema.prisma` | **New** — add to landing root |
| `src/lib/blog-db.ts` | **New** |
| `src/lib/blog-admin-auth.ts` | **New** |
| `src/lib/blog-slug.ts` | **New** |
| `src/app/api/blog/route.ts` | **New** |
| `src/app/api/blog/[id]/route.ts` | **New** |
| `src/app/api/admin/auth/route.ts` | **New** |
| `src/app/api/admin/blog/route.ts` | **New** |
| `src/app/api/admin/blog/[id]/route.ts` | **New** |
| `src/app/blog/page.tsx` | **Replace** existing static version |
| `src/app/blog/[slug]/page.tsx` | **Replace** existing static version |
| `src/app/admin/login/page.tsx` | **New** |
| `src/app/admin/blog/page.tsx` | **New** |
| `src/app/admin/blog/new/page.tsx` | **New** |
| `src/app/admin/blog/[id]/page.tsx` | **New** |

---

## Environment variables — add to landing `.env`

```env
# Database (SQLite — zero config, file-based)
DATABASE_URL="file:./blog.db"

# Admin panel password — set this to something strong
BLOG_ADMIN_PASSWORD=your_admin_password_here

# Session signing secret — generate with: openssl rand -hex 32
BLOG_ADMIN_SECRET=your_32_char_secret_here

# Landing site base URL (used for internal API calls during SSR)
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
```

### Using PostgreSQL instead of SQLite
Change `schema.prisma` datasource:
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```
And set:
```env
DATABASE_URL="postgresql://user:pass@host:5432/landing_blog"
```

---

## Setup commands

```bash
cd /path/to/workflow-suite  # landing root

# 1. Generate Prisma client
npx prisma generate

# 2. Create database + tables
npx prisma db push

# 3. (Optional) Migrate existing 6 hardcoded posts to DB
node scripts/migrate-blog-posts.js
```

---

## Migrate existing 6 posts to DB (optional)

Create `scripts/migrate-blog-posts.js` in the landing root:

```js
const { PrismaClient } = require('./src/generated/prisma');
const prisma = new PrismaClient();

const posts = [
  {
    slug: 'ats-vs-hrms-what-is-the-difference',
    title: "ATS vs HRMS: What's the Difference and Why You Need Both",
    excerpt: 'Understand the core differences between Applicant Tracking Systems and HR Management Systems.',
    content: '<p>Your existing blog content here...</p>',
    category: 'HR & Recruiting',
    readTime: '6 min read',
    coverGradient: 'from-teal-500 to-cyan-600',
    featured: true,
    published: true,
    publishedAt: new Date(),
  },
  // Add other 5 posts similarly
];

async function main() {
  for (const post of posts) {
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      update: {},
      create: post,
    });
    console.log(`Migrated: ${post.title}`);
  }
  console.log('Done!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
```

Run: `node scripts/migrate-blog-posts.js`

---

## Admin access

Navigate to: `https://yourdomain.com/admin/login`
Password: whatever you set in `BLOG_ADMIN_PASSWORD`

Features:
- Create posts with HTML content (supports `<h2>`, `<p>`, `<ul>`, `<code>`, `<strong>`, etc.)
- Pick cover colour from 6 gradient options
- Set category and read time
- Toggle featured (shows in featured section at top of /blog)
- Publish / unpublish without deleting
- Live card preview while writing
- One-click delete with confirmation

---

## Securing the admin panel

The admin is password-only (no user table). For production:
1. Use a strong password (20+ chars) in `BLOG_ADMIN_PASSWORD`
2. Consider adding IP allowlist in middleware if cPanel supports it
3. Add `BLOG_ADMIN_SECRET` as a 32+ char random string

---

## Content format

The `content` field accepts raw HTML. When writing posts:
- Use `<h2>` for section headings
- Use `<p>` for paragraphs
- Use `<ul><li>` for bullet lists
- Use `<code>` for inline code, `<pre><code>` for code blocks
- Use `<strong>` for bold, `<em>` for italic

The blog post page renders via `dangerouslySetInnerHTML`.

> **Optional upgrade:** Install `react-markdown` and switch to Markdown content:
> ```bash
> npm install react-markdown
> ```
> Then replace `dangerouslySetInnerHTML` in `[slug]/page.tsx` with:
> ```tsx
> import ReactMarkdown from 'react-markdown';
> <ReactMarkdown>{post.content}</ReactMarkdown>
> ```

