import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CalendarDays, Clock3 } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { BLOG_POSTS, blogImage, blogWordCount, type BlogPost } from '../data/blogs';
import { NotFoundPage } from './NotFoundPage';
import { CmsBlog, fetchSiteContent, textParagraphs, useSiteContent } from '../services/siteContent';

type MergedBlog = BlogPost & { imageUrl?: string; dateLabel?: string };

/** Owner CMS blog -> built-in blog shape so cards/pages render identically. */
const cmsToBlogPost = (blog: CmsBlog): MergedBlog => {
  const blocks = textParagraphs(blog.body);
  const sections: { h: string; p: string[] }[] = [];
  let intro = '';
  for (const block of blocks) {
    if (block.startsWith('## ')) {
      sections.push({ h: block.slice(3).trim(), p: [] });
    } else if (!intro && sections.length === 0) {
      intro = block;
    } else if (sections.length > 0) {
      sections[sections.length - 1].p.push(block);
    } else {
      sections.push({ h: blog.title, p: [block] });
    }
  }
  const date = blog.updatedAt ? new Date(blog.updatedAt) : null;
  return {
    slug: blog.slug,
    title: blog.title,
    description: blog.excerpt || intro.slice(0, 180),
    category: blog.category,
    keyword: blog.category,
    servicePath: '/post-requirement',
    imageAlt: blog.title,
    intro: intro || blog.excerpt,
    sections: sections.filter((sec) => sec.p.length > 0),
    faqs: [],
    imageUrl: blog.imageUrl || undefined,
    dateLabel:
      date && !Number.isNaN(date.getTime())
        ? date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
        : undefined,
  };
};

/** Published owner blogs first, then built-in guides (CMS wins on slug clash). */
const useMergedBlogs = (): MergedBlog[] => {
  const { blogs } = useSiteContent();
  return useMemo(() => {
    const cms = blogs.filter((b) => b.status === 'published').map(cmsToBlogPost);
    const cmsSlugs = new Set(cms.map((b) => b.slug));
    return [...cms, ...BLOG_POSTS.filter((b) => !cmsSlugs.has(b.slug))];
  }, [blogs]);
};

const DATE = '27 December 2026';
const readMins = (b: BlogPost) => Math.max(3, Math.round(blogWordCount(b) / 200));

const Card: React.FC<{ b: MergedBlog }> = ({ b }) => (
  <article className="vz-card vz-card-hover">
    <Link to={`/blog/${b.slug}`} className="flex h-full flex-col">
      <img src={b.imageUrl || blogImage(b.slug)} alt={b.imageAlt} loading="lazy" decoding="async" width={800} height={500} className="vz-card-img" />
      <div className="vz-card-body">
        <p className="text-xs font-bold uppercase tracking-wide text-[#0b7a43]">{b.category}</p>
        <h3 className="vz-card-title mt-2 line-clamp-2 min-h-[3rem] text-lg text-[#10241e]">{b.title}</h3>
        <p className="vz-card-text line-clamp-3 text-[#42564c]">{b.description}</p>
        <p className="vz-card-meta text-[#6b7d72]">
          <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{b.dateLabel || DATE}</span>
          <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{readMins(b)} min read</span>
        </p>
      </div>
    </Link>
  </article>
);

export const BlogIndexPage: React.FC = () => {
  const allPosts = useMergedBlogs();
  const cats = useMemo(() => ['All', ...Array.from(new Set(allPosts.map((b) => b.category)))], [allPosts]);
  const [cat, setCat] = useState('All');
  const posts = cat === 'All' ? allPosts : allPosts.filter((b) => b.category === cat);
  const url = 'https://vaziro.in/blog';
  return (
    <div className="bg-[#fcfbf8] text-[#1e2824]">
      <SEOHead title="Home Care Blog | Guides for Delhi NCR Families — Vaziro"
        description="Practical guides on hiring home nurses, caregivers, physiotherapists, cooks, tutors, japa maids, fitness trainers and yoga instructors in Delhi NCR."
        keywords="home care blog Delhi NCR, home nurse guide, elderly care tips, physiotherapy at home, hire home cook, home tutor guide, Vaziro blog"
        canonical={url} ogImage={allPosts[0] ? allPosts[0].imageUrl || `https://vaziro.in${blogImage(allPosts[0].slug)}` : undefined}
        schema={{ '@context': 'https://schema.org', '@type': 'Blog', name: 'Vaziro Home Care Blog', url,
          blogPost: allPosts.slice(0, 20).map((b) => ({ '@type': 'BlogPosting', headline: b.title, url: `${url}/${b.slug}` })) }} />
      <section className="border-b border-[#dce6df] bg-[#f2f7ee] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#0b7a43]">Vaziro Blog</p>
          <h1 className="mt-3 max-w-3xl text-3xl font-extrabold tracking-tight text-[#10241e] sm:text-5xl">Home care guides for Delhi NCR families</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-[#42564c]">Honest, practical advice on hiring and working with home nurses, caregivers, physiotherapists, cooks, tutors and more — written for families in Delhi, Noida, Gurugram, Ghaziabad and Greater Noida.</p>
          <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label="Blog categories">
            {cats.map((c) => (
              <button key={c} onClick={() => setCat(c)} className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition ${cat === c ? 'border-[#183e33] bg-[#183e33] text-white' : 'border-[#cbd8cd] bg-white text-[#37473f] hover:border-[#183e33]'}`}>{c}</button>
            ))}
          </div>
        </div>
      </section>
      <section className="py-12 sm:py-16">
        <div className="vz-container vz-grid sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((b) => <Card key={b.slug} b={b} />)}
        </div>
      </section>
    </div>
  );
};

export const BlogPostPage: React.FC = () => {
  const { slug } = useParams();
  const allPosts = useMergedBlogs();
  const [cmsLoaded, setCmsLoaded] = useState(false);
  useEffect(() => {
    let alive = true;
    fetchSiteContent().finally(() => { if (alive) setCmsLoaded(true); });
    return () => { alive = false; };
  }, []);
  const b = allPosts.find((x) => x.slug === slug);
  if (!b) {
    // A CMS-only slug must not 404 while owner content is still loading.
    return cmsLoaded ? (
      <NotFoundPage />
    ) : (
      <div className="flex min-h-[50vh] items-center justify-center text-sm font-semibold text-neutral-500">Loading…</div>
    );
  }
  const url = `https://vaziro.in/blog/${b.slug}`;
  const related = allPosts.filter((x) => x.slug !== b.slug && x.category === b.category).slice(0, 3);
  const schema = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'BlogPosting', headline: b.title, description: b.description, image: b.imageUrl || `https://vaziro.in${blogImage(b.slug)}`,
      datePublished: '2026-12-27', dateModified: '2026-12-27', mainEntityOfPage: url, articleSection: b.category,
      author: { '@type': 'Organization', name: 'Vaziro', url: 'https://vaziro.in/' },
      publisher: { '@type': 'Organization', name: 'Vaziro', logo: { '@type': 'ImageObject', url: 'https://vaziro.in/logo-dark-v3.png' } } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://vaziro.in/' },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://vaziro.in/blog' },
      { '@type': 'ListItem', position: 3, name: b.title, item: url } ] },
    { '@type': 'FAQPage', mainEntity: b.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
  ] };
  return (
    <div className="bg-[#fcfbf8] text-[#1e2824]">
      <SEOHead title={`${b.title} | Vaziro`} description={b.description}
        keywords={`${b.keyword}, ${b.category.toLowerCase()} Delhi NCR, Vaziro`}
        canonical={url} ogType="article" ogImage={b.imageUrl || `https://vaziro.in${blogImage(b.slug)}`} schema={schema} />
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <nav aria-label="Breadcrumb" className="text-xs font-semibold text-[#6b7d72]">
          <Link to="/" className="hover:text-[#0b7a43]">Home</Link> {' / '}
          <Link to="/blog" className="hover:text-[#0b7a43]">Blog</Link> {' / '}
          <span className="text-[#37473f]">{b.category}</span>
        </nav>
        <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-[#10241e] sm:text-4xl">{b.title}</h1>
        <p className="mt-4 flex flex-wrap items-center gap-3 text-xs font-semibold text-[#6b7d72]">
          <span className="rounded-full bg-[#eef6e9] px-3 py-1 text-[#0b7a43]">{b.category}</span>
          <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{b.dateLabel || DATE}</span>
          <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{readMins(b)} min read</span>
        </p>
        {b.answer && (
          <section aria-label="Quick answer" className="mt-6 rounded-3xl border border-[#cfe3c2] bg-[#f2f7ee] p-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-[#0b7a43]">Quick answer</h2>
            <p className="mt-2 text-base font-medium leading-8 text-[#10241e]">{b.answer}</p>
          </section>
        )}
        <img src={b.imageUrl || blogImage(b.slug)} alt={b.imageAlt} width={1200} height={675} decoding="async" className="mt-7 aspect-video w-full rounded-3xl object-cover" />
        <p className="mt-8 text-base leading-8 text-[#37473f] sm:text-lg sm:leading-9">{b.intro}</p>
        {b.sections.map((s) => (
          <section key={s.h} className="mt-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#10241e]">{s.h}</h2>
            {s.p.map((para, i) => <p key={i} className="mt-4 text-base leading-8 text-[#42564c]">{para}</p>)}
          </section>
        ))}
        {b.faqs.length > 0 && (
        <section className="mt-12 rounded-3xl border border-[#e7e8df] bg-white p-6 sm:p-8">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#10241e]">Frequently asked questions</h2>
          {b.faqs.map((f) => (
            <div key={f.q} className="mt-6 border-t border-[#eef0e6] pt-5 first:border-0 first:pt-0">
              <h3 className="font-bold text-[#10241e]">{f.q}</h3>
              <p className="mt-2 text-sm leading-7 text-[#42564c] sm:text-base">{f.a}</p>
            </div>
          ))}
        </section>
        )}
        <section className="mt-10 rounded-3xl bg-[#183e33] p-6 text-white sm:p-8">
          <h2 className="text-xl font-extrabold sm:text-2xl">Need help at home in Delhi NCR?</h2>
          <p className="mt-2 text-sm leading-6 text-[#c0d0c2]">Post your requirement free on Vaziro, compare quotations from independent professionals, and chat directly — no placement commission.</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Link to="/post-requirement" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-[#c9f27d] px-5 text-sm font-semibold text-[#203c32]">Post a requirement free <ArrowRight className="h-4 w-4" /></Link>
            <Link to={b.servicePath} className="inline-flex min-h-12 items-center justify-center rounded-md border border-white/25 px-5 text-sm font-semibold text-white">Explore this service</Link>
          </div>
        </section>
      </article>
      {related.length > 0 && (
        <section className="border-t border-[#dce6df] bg-white py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#10241e]">Related guides</h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.map((r) => <Card key={r.slug} b={r} />)}</div>
          </div>
        </section>
      )}
    </div>
  );
};
