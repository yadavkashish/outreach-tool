import React, { useMemo, useState } from 'react';
import { Card, PageHeading } from './components';

const ycIndia = 'https://www.ycombinator.com/companies/location/india';
const startups = [
  { name: 'Bolna AI', city: 'Bengaluru', product: 'Voice AI orchestration for enterprise calls.', reason: 'I want to explore how my Buddy voice assistant work could help build reliable, useful voice experiences.', source: ycIndia },
  { name: 'Rowboat Labs', city: 'Bengaluru', product: 'An AI coworker built around a local knowledge graph.', reason: 'I want to learn from a product that connects knowledge retrieval with everyday work, close to the RAG chatbot systems I have built.', source: ycIndia },
  { name: 'Cashfree Payments', city: 'Bengaluru', product: 'Payments infrastructure for Indian businesses, including gateways, payouts, and verification.', reason: 'I want to apply what I learned while building Amora payments and Shopify apps to a payments product with practical developer workflows.', source: 'https://www.ycombinator.com/companies/cashfree-payments' },
  { name: 'Razorpay', city: 'Bengaluru', product: 'Payments and banking products for businesses.', reason: 'I am interested in the product and engineering problems behind payments, where my Amora payments work gives me a useful starting point.', source: ycIndia },
  { name: 'Cardboard', city: 'Bengaluru', product: 'AI-assisted video editing for creators and marketing teams.', reason: 'I want to see how an AI product can keep a complex workflow understandable and editable, a principle I used in Relay.', source: ycIndia },
  { name: 'Floworks', city: 'Bengaluru', product: 'AI employees for sales, scheduling, and revenue operations.', reason: 'I want to compare Relay’s careful, human-reviewed outreach approach with an AI workflow product for sales operations.', source: ycIndia },
  { name: 'Lab0', city: 'Bengaluru', product: 'Agentic systems for enterprise software implementation.', reason: 'I want to learn how agentic systems can turn complex business context into dependable implementation work.', source: ycIndia },
  { name: 'CORE', city: 'Bengaluru', product: 'An open-source, self-hostable AI personal assistant.', reason: 'I want to contribute my RAG chatbot and Relay experience to a product that connects personal context with useful automation.', source: ycIndia },
  { name: 'xPay', city: 'Bengaluru', product: 'Commerce, billing, tax, and payments infrastructure for global SaaS companies.', reason: 'I want to deepen my understanding of payments and commerce systems after building Amora payments and Shopify apps.', source: ycIndia },
  { name: 'Infinity', city: 'Bengaluru', product: 'Cross-border banking and payments for Indian businesses.', reason: 'I am drawn to the engineering behind cross-border money movement and how thoughtful product design can make it easier to use.', source: ycIndia },
  { name: 'SureBright', city: 'New Delhi', product: 'An AI-powered embedded warranty platform for e-commerce checkouts.', reason: 'I want to explore embedded e-commerce experiences where my Shopify app work and payments knowledge are directly relevant.', source: ycIndia },
  { name: 'Landeed', city: 'Hyderabad', product: 'AI-native property intelligence, verification, and transaction infrastructure.', reason: 'I want to work on turning fragmented information into clear, trustworthy workflows, which connects with my RAG chatbot experience.', source: ycIndia },
  { name: 'Solari AI', city: 'Mumbai', product: 'Ready-to-use AI agents for non-technical teams.', reason: 'I want to help make AI agents approachable for people who need outcomes rather than another complex tool.', source: ycIndia },
  { name: 'Zepto', city: 'Mumbai', product: 'Rapid grocery delivery through a network of micro-warehouses.', reason: 'I want to learn from a high-velocity consumer product where clear product systems have an immediate real-world impact.', source: ycIndia },
  { name: 'Waybill', city: 'Bengaluru', product: 'Procurement, shipping, customs, and inventory operations for hardware teams.', reason: 'I want to study how software can simplify a multi-step operational workflow, much like I aimed to do with Relay.', source: ycIndia },
];

export function StartupShortlist() {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('All cities');
  const cities = [...new Set(startups.map(startup => startup.city))];
  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return startups.filter(startup => (city === 'All cities' || startup.city === city)
      && (!term || [startup.name, startup.city, startup.product, startup.reason].join(' ').toLowerCase().includes(term)));
  }, [query, city]);

  return <>
    <PageHeading eyebrow="STARTUP SHORTLIST" title="Companies I want to learn from."><span className="result-count" aria-live="polite">{visible.length} of {startups.length} companies</span></PageHeading>
    <p className="startup-intro">A static research shortlist from the YC India directory. It is separate from People and outreach, and does not indicate that any company is hiring.</p>
    <Card className="startup-tools"><label className="search-field"><span>Search shortlist</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Company, product, or experience" /></label><label className="sort-field"><span>City</span><select value={city} onChange={event => setCity(event.target.value)}><option>All cities</option>{cities.map(item => <option key={item}>{item}</option>)}</select></label></Card>
    <div className="startup-grid">
      {visible.map(startup => <article className="startup-card" key={startup.name}>
        <div className="startup-card-top"><div><span className="eyebrow">{startup.city}</span><h2>{startup.name}</h2></div><a className="source-link" href={startup.source} target="_blank" rel="noreferrer">YC source <span aria-hidden="true">↗</span></a></div>
        <div className="startup-product"><span>PRODUCT</span><p>{startup.product}</p></div>
        <div className="startup-reason"><span>WHY I WANT TO WORK HERE</span><p>{startup.reason}</p></div>
      </article>)}
      {!visible.length && <Card className="empty-state"><div className="empty-icon">⌕</div><h2>No companies found</h2><p>Try a different city or search term.</p></Card>}
    </div>
  </>;
}
