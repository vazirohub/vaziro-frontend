import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CalendarDays, Clock3 } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { BLOG_POSTS, blogImage, blogWordCount, type BlogPost } from '../data/blogs';
import { NotFoundPage } from './NotFoundPage';

const DATE = '27 December 2026';
const readMins = (b: BlogPost) => Math.max(3, Math.round(blogWordCount(b) / 200));

const Card: React.FC<{ b: BlogPost }> = ({ b }) => (
  <article className="overflow-hidden rounded-3xl border border-[#e7e8df] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
    <Link to={`/blog/${b.slug}`} className="block">
      <img src={blogImage(b.slug)} alt={b.imageAlt} loading="lazy" decoding="async" width={800} height={500} className="aspect-[8/5] w-full object-cover" />
      <div className="p-5">
        <p className="text-xs font-bold uppercase tracking-wide text-[#108a00]">{b.category}</p>
        <h3 className="mt-2 text-lg font-extrabold leading-snug text-[#10241e]">{b.title}</h3>
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#42564c]">{b.description}</p>
        <p className="mt-4 flex items-center gap-3 text-xs font-semibold text-[#6b7d72]">
          <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{DATE}</span>
          <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{readMins(b)} min read</span>
        </p>
      </div>
    </Link>
  </article>
);

export const BlogIndexPage: React.FC = () => {
  const cats = useMemo(() => ['All', ...Array.from(new Set(BLOG_POSTS.map((b) => b.category)))], []);
  const [cat, setCat] = useState('All');
  const posts = cat === 'All' ? BLOG_POSTS : BLOG_POSTS.filter((b) => b.category === cat);
  const url = 'https://vaziro.in/blog';
  return (
    <div className="bg-[#fcfbf8] text-[#1e2824]">
      <SEOHead title="Home Care Blog | Guides for Delhi NCR Families — Vaziro"
        description="Practical guides on hiring home nurses, caregivers, physiotherapists, cooks, tutors, japa maids, fitness trainers and yoga instructors in Delhi NCR."
        keywords="home care blog Delhi NCR, home nurse guide, elderly care tips, physiotherapy at home, hire home cook, home tutor guide, Vaziro blog"
        canonical={url} ogImage={BLOG_POSTS[0] ? `https://vaziro.in${blogImage(BLOG_POSTS[0].slug)}` : undefined}
        schema={{ '@context': 'https://schema.org', '@type': 'Blog', name: 'Vaziro Home Care Blog', url,
          blogPost: BLOG_POSTS.slice(0, 20).map((b) => ({ '@type': 'BlogPosting', headline: b.title, url: `${url}/${b.slug}` })) }} />
      <section className="border-b border-[#dce6df] bg-[#f2f7ee] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#108a00]">Vaziro Blog</p>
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
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:px-8">
          {posts.map((b) => <Card key={b.slug} b={b} />)}
        </div>
      </section>
    </div>
  );
};

export const BlogPostPage: React.FC = () => {
  const { slug } = useParams();
  const b = BLOG_POSTS.find((x) => x.slug === slug);
  if (!b) return <NotFoundPage />;
  const url = `https://vaziro.in/blog/${b.slug}`;
  const related = BLOG_POSTS.filter((x) => x.slug !== b.slug && x.category === b.category).slice(0, 3);
  const schema = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'BlogPosting', headline: b.title, description: b.description, image: `https://vaziro.in${blogImage(b.slug)}`,
      datePublished: '2026-12-27', dateModified: '2026-12-27', mainEntityOfPage: url, articleSection: b.category,
      author: { '@type': 'Organization', name: 'Vaziro', url: 'https://vaziro.in/' },
      publisher: { '@type': 'Organization', name: 'Vaziro', logo: { '@type': 'ImageObject', url: 'https://vaziro.in/logo.png' } } },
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
        canonical={url} ogType="article" ogImage={`https://vaziro.in${blogImage(b.slug)}`} schema={schema} />
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <nav aria-label="Breadcrumb" className="text-xs font-semibold text-[#6b7d72]">
          <Link to="/" className="hover:text-[#108a00]">Home</Link> {' / '}
          <Link to="/blog" className="hover:text-[#108a00]">Blog</Link> {' / '}
          <span className="text-[#37473f]">{b.category}</span>
        </nav>
        <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-[#10241e] sm:text-4xl">{b.title}</h1>
        <p className="mt-4 flex flex-wrap items-center gap-3 text-xs font-semibold text-[#6b7d72]">
          <span className="rounded-full bg-[#eef6e9] px-3 py-1 text-[#108a00]">{b.category}</span>
          <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{DATE}</span>
          <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{readMins(b)} min read</span>
        </p>
        {b.answer && (
          <section aria-label="Quick answer" className="mt-6 rounded-3xl border border-[#cfe3c2] bg-[#f2f7ee] p-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-[#108a00]">Quick answer</h2>
            <p className="mt-2 text-base font-medium leading-8 text-[#10241e]">{b.answer}</p>
          </section>
        )}
        <img src={blogImage(b.slug)} alt={b.imageAlt} width={1200} height={675} decoding="async" className="mt-7 aspect-video w-full rounded-3xl object-cover" />
        <p className="mt-8 text-base leading-8 text-[#37473f] sm:text-lg sm:leading-9">{b.intro}</p>
        {b.sections.map((s) => (
          <section key={s.h} className="mt-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#10241e]">{s.h}</h2>
            {s.p.map((para, i) => <p key={i} className="mt-4 text-base leading-8 text-[#42564c]">{para}</p>)}
          </section>
        ))}
        <section className="mt-12 rounded-3xl border border-[#e7e8df] bg-white p-6 sm:p-8">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#10241e]">Frequently asked questions</h2>
          {b.faqs.map((f) => (
            <div key={f.q} className="mt-6 border-t border-[#eef0e6] pt-5 first:border-0 first:pt-0">
              <h3 className="font-bold text-[#10241e]">{f.q}</h3>
              <p className="mt-2 text-sm leading-7 text-[#42564c] sm:text-base">{f.a}</p>
            </div>
          ))}
        </section>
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
