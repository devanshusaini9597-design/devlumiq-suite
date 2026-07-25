'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Sparkles, BookOpen, Database, HardDrive } from 'lucide-react';
import Navbar from '@/app/components/Navbar';
import Footer from '@/app/components/Footer';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { pickBlogLocale } from '@/lib/blog-i18n';
import type { PublishedBlogPost, BlogListMeta } from '@/lib/blog-posts';

const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

function formatDate(dateStr: string | null, locale: string): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString(locale === 'mk' ? 'mk-MK' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default function BlogPageClient({
  posts,
  meta,
}: {
  posts: PublishedBlogPost[];
  meta: BlogListMeta;
}) {
  const { t, locale } = useLandingLocale();
  const featured = posts.filter((p) => p.featured);
  const rest = posts.filter((p) => !p.featured);

  const renderPost = (post: PublishedBlogPost, variant: 'card' | 'row') => {
    const loc = pickBlogLocale(post.locales, locale);
    if (variant === 'card') {
      return (
        <Link
          key={post.id}
          href={`/blog/${post.slug}`}
          className="group block rounded-2xl overflow-hidden glass border border-white/10 hover:border-brand-500/30 transition-all hover:shadow-lg hover:shadow-brand-500/5"
        >
          <div className={`h-32 bg-gradient-to-br ${post.coverGradient}`} />
          <div className="p-6">
            <span className="text-xs text-accent-cyan font-semibold uppercase tracking-wide">
              {loc.category}
            </span>
            <h3 className="mt-2 text-lg font-bold text-white group-hover:text-accent-cyan transition-colors line-clamp-2">
              {loc.title}
            </h3>
            <p className="mt-2 text-sm text-white/50 line-clamp-3">{loc.excerpt}</p>
            <div className="mt-4 flex items-center gap-3 text-xs text-white/40">
              <span>{loc.readTime}</span>
              {post.publishedAt && (
                <>
                  <span>·</span>
                  <span>{formatDate(post.publishedAt, locale)}</span>
                </>
              )}
            </div>
          </div>
        </Link>
      );
    }

    return (
      <Link
        key={post.id}
        href={`/blog/${post.slug}`}
        className="group flex gap-5 py-6 hover:bg-white/[0.03] -mx-4 px-4 rounded-xl transition-colors"
      >
        <div className={`flex-shrink-0 w-16 h-16 rounded-xl bg-gradient-to-br ${post.coverGradient}`} />
        <div className="min-w-0">
          <span className="text-xs text-accent-cyan font-semibold uppercase tracking-wide">
            {loc.category}
          </span>
          <h3 className="mt-1 font-bold text-white group-hover:text-accent-cyan transition-colors line-clamp-2">
            {loc.title}
          </h3>
          <p className="mt-1 text-sm text-white/50 line-clamp-2">{loc.excerpt}</p>
          <div className="mt-2 flex items-center gap-3 text-xs text-white/40">
            <span>{loc.readTime}</span>
            {post.publishedAt && (
              <>
                <span>·</span>
                <span>{formatDate(post.publishedAt, locale)}</span>
              </>
            )}
          </div>
        </div>
      </Link>
    );
  };

  return (
    <main className="relative">
      <Navbar />

      <section className="relative min-h-[50vh] flex items-center justify-center overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 bg-hero-glow" />
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-brand-600/10 blur-[120px]" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-strong mb-8"
          >
            <Sparkles className="w-4 h-4 text-accent-cyan" />
            <span className="text-xs font-semibold tracking-wide text-white/80 uppercase">
              {t('blogPage.badge')}
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6"
          >
            {t('blogPage.title')}
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="text-lg sm:text-xl text-white/60 max-w-2xl mx-auto"
          >
            {t('blogPage.subtitle')}
          </motion.p>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={3}
            className="mt-6 inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass border border-white/10 text-xs text-white/45"
          >
            {meta.connectedToDatabase ? (
              <>
                <Database className="w-3.5 h-3.5 text-accent-cyan" />
                {t('blogPage.dbConnected')}
              </>
            ) : (
              <>
                <HardDrive className="w-3.5 h-3.5 text-amber-400" />
                {t('blogPage.dbFallback')}
              </>
            )}
          </motion.div>
        </div>
      </section>

      <section className="relative py-16 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          {posts.length === 0 && (
            <div className="text-center py-20">
              <BookOpen className="w-12 h-12 text-white/20 mx-auto mb-4" />
              <p className="text-white/50">{t('blogPage.noPosts')}</p>
            </div>
          )}

          {featured.length > 0 && (
            <div className="mb-14">
              <h2 className="text-xs font-semibold tracking-widest uppercase text-white/40 mb-6">
                {t('blogPage.featured')}
              </h2>
              <div className="grid gap-6 md:grid-cols-2">
                {featured.map((post) => renderPost(post, 'card'))}
              </div>
            </div>
          )}

          {rest.length > 0 && (
            <div>
              {featured.length > 0 && (
                <h2 className="text-xs font-semibold tracking-widest uppercase text-white/40 mb-6">
                  {t('blogPage.allPosts')}
                </h2>
              )}
              <div className="divide-y divide-white/10">
                {rest.map((post) => renderPost(post, 'row'))}
              </div>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
}
