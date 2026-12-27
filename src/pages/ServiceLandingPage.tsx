import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BadgeCheck, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import { SEOHead } from '../components/SEOHead';
import { SEO_SERVICES, seoServiceByPath } from '../data/seoServices';
import { NotFoundPage } from './NotFoundPage';

const CITIES=['Delhi','Noida','Gurugram','Ghaziabad','Greater Noida'];
export const ServiceLandingPage:React.FC=()=>{
 const {servicePath}=useParams(); const s=servicePath?seoServiceByPath(servicePath):undefined;
 if(!s) return <NotFoundPage/>;
 const url=`https://vaziro.in/services/${s.path}`;
 const schema={'@context':'https://schema.org','@graph':[
  {'@type':'Service','@id':`${url}#service`,name:s.name,serviceType:s.name,url,description:s.description,
   provider:{'@type':'Organization',name:'Vaziro',url:'https://vaziro.in/'},
   areaServed:CITIES.map(c=>({'@type':'City',name:c}))},
  {'@type':'BreadcrumbList',itemListElement:[
   {'@type':'ListItem',position:1,name:'Home',item:'https://vaziro.in/'},
   {'@type':'ListItem',position:2,name:'Professionals',item:'https://vaziro.in/professionals'},
   {'@type':'ListItem',position:3,name:s.name,item:url}]},
  {'@type':'FAQPage',mainEntity:s.faqs.map(f=>({'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a}}))},
 ]};
 return(<div className="bg-[#fcfbf8] text-[#1e2824]">
  <SEOHead title={s.title} description={s.description} keywords={`${s.keyword}, ${s.name.toLowerCase()} near me, hire ${s.name.toLowerCase()} Delhi, ${s.name.toLowerCase()} Noida, ${s.name.toLowerCase()} Gurugram, Vaziro`} canonical={url} ogImage={`https://vaziro.in${s.image}`} schema={schema}/>
  <nav aria-label="Breadcrumb" className="mx-auto max-w-7xl px-4 pt-6 text-sm text-slate-600 sm:px-6 lg:px-8">
   <ol className="flex flex-wrap gap-1"><li><Link className="hover:underline" to="/">Home</Link> /</li>
   <li><Link className="hover:underline" to="/professionals">Professionals</Link> /</li>
   <li aria-current="page" className="font-semibold text-emerald-900">{s.name}</li></ol></nav>
  <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-16">
   <div>
    <p className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-800"><MapPin className="h-3.5 w-3.5"/> Delhi · Noida · Gurugram · Ghaziabad</p>
    <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">{s.h1}</h1>
    <p className="mt-4 text-base leading-7 text-slate-700 sm:text-lg">{s.intro}</p>
    <div className="mt-6 flex flex-wrap gap-3">
     <Link to={`/post-requirement?category=${s.category}`} className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-6 py-3 font-bold text-white hover:bg-emerald-800">Post your requirement free <ArrowRight className="h-4 w-4"/></Link>
     <Link to={`/professionals?category=${s.category}`} className="inline-flex items-center gap-2 rounded-full border border-emerald-700 px-6 py-3 font-bold text-emerald-800 hover:bg-emerald-50">Browse {s.name.toLowerCase()} profiles</Link>
    </div>
    <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
     <span className="inline-flex items-center gap-1"><BadgeCheck className="h-4 w-4 text-emerald-700"/> Identity-checked profiles</span>
     <span className="inline-flex items-center gap-1"><ShieldCheck className="h-4 w-4 text-emerald-700"/> No placement commission</span></p>
   </div>
   <img src={s.image} alt={s.imageAlt} width={1200} height={800} loading="eager" fetchPriority="high" decoding="async" className="aspect-[3/2] w-full rounded-3xl object-cover shadow-lg"/>
  </section>
  <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
   <h2 className="text-2xl font-extrabold">What a {s.name.toLowerCase()} on Vaziro can help with</h2>
   <ul className="mt-5 grid gap-3 sm:grid-cols-2">
    {s.includes.map(i=><li key={i} className="flex gap-2 rounded-2xl bg-white p-4 shadow-sm"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"/><span>{i}</span></li>)}
   </ul>
   <h2 className="mt-12 text-2xl font-extrabold">How hiring works on Vaziro</h2>
   <ol className="mt-5 grid gap-3 md:grid-cols-3">
    {[['1. Post free','Describe your need, city and timings. Posting a requirement on Vaziro is free.'],
      ['2. Compare quotes','Independent professionals respond with profiles and quotations. Chat directly and check verification badges.'],
      ['3. Hire directly','Agree the rate and schedule with the professional. Vaziro charges no placement commission.']]
     .map(([t,d])=><li key={t} className="rounded-2xl bg-white p-5 shadow-sm"><h3 className="font-bold">{t}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{d}</p></li>)}
   </ol>
   <h2 className="mt-12 text-2xl font-extrabold">{s.name} in Delhi NCR — common questions</h2>
   <div className="mt-5 space-y-3">{s.faqs.map(f=>(
    <details key={f.q} className="rounded-2xl bg-white p-5 shadow-sm"><summary className="cursor-pointer font-bold">{f.q}</summary>
    <p className="mt-2 text-sm leading-6 text-slate-600">{f.a}</p></details>))}</div>
   <h2 className="mt-12 text-2xl font-extrabold">More home services in Delhi NCR</h2>
   <ul className="mt-5 flex flex-wrap gap-2">
    {SEO_SERVICES.filter(x=>x.path!==s.path).map(x=>(
     <li key={x.path}><Link to={`/services/${x.path}`} className="inline-block rounded-full border border-emerald-200 bg-white px-4 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-50">{x.keyword.replace(' in Delhi NCR','')} in Delhi NCR</Link></li>))}
   </ul>
  </section></div>);
};
