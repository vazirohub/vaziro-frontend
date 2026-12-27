import data from './blogs.json';
export interface BlogSection { h: string; p: string[] }
export interface BlogFaq { q: string; a: string }
export interface BlogPost {
  slug: string; title: string; description: string; category: string;
  keyword: string; servicePath: string; imageAlt: string; answer?: string; intro: string;
  sections: BlogSection[]; faqs: BlogFaq[];
}
export const BLOG_POSTS = data as BlogPost[];
export const blogImage = (slug: string) =>
  slug === 'home-nurse-for-elderly-parents'
    ? `/assets/blog/${slug}-polo-natural-v2.webp`
    : `/assets/blog/${slug}-polo-natural.webp`;
export const blogWordCount = (b: BlogPost) =>
  [b.answer ?? '', b.intro, ...b.sections.flatMap((s) => [s.h, ...s.p]), ...b.faqs.flatMap((f) => [f.q, f.a])]
    .join(' ').split(/\s+/).filter(Boolean).length;
