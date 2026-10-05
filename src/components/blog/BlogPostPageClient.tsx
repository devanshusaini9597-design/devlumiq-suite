'use client';

import Link from 'next/link';
import DOMPurify from 'isomorphic-dompurify';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  User,
  Sparkles,
  BookOpen,
  Info,
  Play,
  Zap,
} from 'lucide-react';
import Navbar from '@/app/components/Navbar';
import Footer from '@/app/components/Footer';
import { useLandingLocale } from '@/components/providers/LandingLocaleProvider';
import { SHOW_DEMO_LOGIN } from '@/lib/landing-mode';
import { fadeUp } from '@/lib/landing-animations';
import { pickBlogLocale } from '@/lib/blog-i18n';
import type { PublishedBlogPost } from '@/lib/blog-posts';

export interface BlogDetailPost {
  slug: string;
  coverGradient: string;
  publishedAt: string | null;
  isSample: boolean;
  fromDatabase: boolean;
  dataSource: 'database' | 'static';
  locales: {
    en: { title: string; excerpt: string; content: string; category: string; readTime: string };
    mk: { title: string; excerpt: string; content: string; category: string; readTime: string };
  };
}

function formatDate(dateStr: string | null, locale: string): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString(locale === 'mk' ? 'mk-MK' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

const articleStyles = `
  text-white/75 leading-relaxed
  [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-white [&_h2]:mt-10 [&_h2]:mb-4 [&_h2]:tracking-tight
  [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-white [&_h3]:mt-8 [&_h3]:mb-3
  [&_p]:mb-5 [&_p]:text-base [&_p]:leading-7
  [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-5 [&_ul]:space-y-2
  [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-5 [&_ol]:space-y-2
  [&_li]:text-base
  [&_a]:text-accent-cyan [&_a]:no-underline hover:[&_a]:underline
  [&_strong]:font-semibold [&_strong]:text-white
  [&_em]:italic [&_em]:text-white/60
  [&_code]:bg-white/10 [&_code]:text-accent-cyan [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-sm [&_code]:font-mono
  [&_pre]:bg-black/40 [&_pre]:text-white/90 [&_pre]:p-4 [&_pre]:rounded-xl [&_pre]:overflow-x-auto [&_pre]:mb-5 [&_pre]:text-sm [&_pre]:border [&_pre]:border-white/10
  [&_pre_code]:bg-transparent [&_pre_code]:p-0
  [&_blockquote]:border-l-4 [&_blockquote]:border-accent-cyan/50 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-white/50
`;

export default function BlogPostPageClient({
  post,
  related,
}: {
  post: BlogDetailPost;
  related: PublishedBlogPost[];
}) {
  const { t, locale } = useLandingLocale();
  const loc = pickBlogLocale(post.locales, locale);

  return (
    <main className="relative">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden pt-24 pb-12 sm:pb-16">
        <div className="absolute inset-0 bg-hero-glow" />
        <div
          className={`absolute inset-0 bg-gradient-to-br ${post.coverGradient} opacity-[0.18]`}
        />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-brand-600/10 blur-[140px]" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-accent-cyan/5 blur-[100px]" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
          >
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass border border-white/10 text-white/70 hover:text-white hover:border-white/20 text-sm mb-8 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              {t('blogPage.backToBlog')}
            </Link>
          </motion.div>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-strong mb-5"
          >
            <Sparkles className="w-3.5 h-3.5 text-accent-cyan" />
            <span className="text-xs font-semibold tracking-widest uppercase text-white/70">
              {loc.category}
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white leading-[1.15] tracking-tight"
          >
            {loc.title}
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={3}
            className="mt-5 text-lg sm:text-xl text-white/55 max-w-3xl leading-relaxed"
          >
            {loc.excerpt}
          </motion.p>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={4}
            className="mt-8 flex flex-wrap items-center gap-4 text-sm text-white/45"
          >
            <span className="inline-flex items-center gap-1.5">
              <User className="w-4 h-4 text-accent-cyan/70" />
              {t('blogPage.writtenBy')}
            </span>
            <span className="hidden sm:inline text-white/20">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-accent-cyan/70" />
              {loc.readTime}
            </span>
            {post.publishedAt && (
              <>
                <span className="hidden sm:inline text-white/20">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-accent-cyan/70" />
                  <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, locale)}</time>
                </span>
              </>
            )}
          </motion.div>
        </div>
      </section>

      {/* Article body */}
      <section className="relative pb-16 sm:pb-20">
        <div className="section-divider" />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16">
          {post.isSample && (
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="mb-8 flex items-start gap-3 px-4 py-3 rounded-xl glass border border-amber-500/20 bg-amber-500/5"
            >
              <Info className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-amber-200/80 leading-relaxed">{t('blogPage.sampleNotice')}</p>
            </motion.div>
          )}

          <motion.article
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="rounded-2xl sm:rounded-3xl glass border border-white/10 p-6 sm:p-10 md:p-12 shadow-2xl shadow-black/20"
          >
            <div
              className={articleStyles}
              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(loc.content) }}
            />
          </motion.article>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mt-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-accent-cyan font-medium hover:text-accent-cyan/80 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              {t('blogPage.allPostsLink')}
            </Link>
            <div className="flex items-center gap-2 text-xs text-white/30">
              <BookOpen className="w-3.5 h-3.5" />
              <span>{loc.category}</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Related posts */}
      {related.length > 0 && (
        <section className="relative py-16 sm:py-20">
          <div className="section-divider" />
          <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-16">
            <motion.h2
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="text-xs font-semibold tracking-widest uppercase text-white/40 mb-8"
            >
              {t('blogPage.relatedPosts')}
            </motion.h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item, i) => {
                const rel = pickBlogLocale(item.locales, locale);
                return (
                <motion.div
                  key={item.id}
                  variants={fadeUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  custom={i}
                >
                  <Link
                    href={`/blog/${item.slug}`}
                    className="group block h-full rounded-2xl overflow-hidden glass border border-white/10 hover:border-brand-500/30 transition-all hover:shadow-lg hover:shadow-brand-500/5"
                  >
                    <div className={`h-28 bg-gradient-to-br ${item.coverGradient}`} />
                    <div className="p-5">
                      <span className="text-xs text-accent-cyan font-semibold uppercase tracking-wide">
                        {rel.category}
                      </span>
                      <h3 className="mt-2 font-bold text-white group-hover:text-accent-cyan transition-colors line-clamp-2">
                        {rel.title}
                      </h3>
                      <p className="mt-2 text-sm text-white/45 line-clamp-2">{rel.excerpt}</p>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs text-accent-cyan/80 font-medium">
                        {t('blogPage.readArticle')}
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              );})}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-16 sm:py-24 relative overflow-hidden">
        <div className="section-divider" />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-16 text-center">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white mb-4">
              {t('blogPage.ctaTitle')}
            </h2>
            <p className="text-white/50 mb-8 max-w-xl mx-auto">{t('blogPage.ctaSub')}</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="/register" className="btn-primary text-base group">
                <Zap className="w-5 h-5 transition-transform duration-300 group-hover:rotate-12" />
                {t('blogPage.ctaRegister')}
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </a>
              {SHOW_DEMO_LOGIN ? (
              <a href="/demo" className="btn-secondary text-base group">
                <Play className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
                {t('blogPage.ctaDemo')}
              </a>
              ) : (
              <a href="/pricing" className="btn-secondary text-base group">
                {t('pricing.cta')}
              </a>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
