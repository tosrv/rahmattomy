// Content for the /hire page. Edit text here — hire.astro only handles layout.

export interface Item {
	title: string;
	text: string;
}

export const hire = {
	seo: {
		title: 'Hire Rahmat Tomy | Fast Company Websites',
		description:
			'Fast, modern company websites for small businesses, built by a full stack developer in Jakarta. Live in as little as 7 days.',
	},
	hero: {
		title: 'Fast, modern company websites. Live in as little as 7 days.',
		subtitle:
			'I design and build clean, lightning-fast websites that make your business look credible and help customers reach you.',
		cta: 'Start a project',
	},
	benefitsTitle: 'What you get',
	benefits: [
		{ title: 'Looks great on every device', text: 'Responsive layouts tested on phones, tablets, and desktops.' },
		{ title: 'Loads in a blink', text: 'Static, optimized pages that score near-perfect on Lighthouse.' },
		{ title: 'Found on Google', text: 'SEO basics included: meta tags, sitemap, and social previews.' },
		{ title: 'Designed for you', text: 'A custom design built around your brand, not a generic template.' },
		{ title: 'On your own domain', text: 'I deploy it to your domain with HTTPS, ready to share.' },
	] as Item[],
	stepsTitle: 'How it works',
	steps: [
		{ title: 'Brief', text: 'Tell me about your business, your goals, and the pages you need.' },
		{ title: 'Design', text: 'I send a first version of the design for your feedback.' },
		{ title: 'Revisions', text: 'We refine it together until it feels right.' },
		{ title: 'Live', text: 'Your website goes live on your domain.' },
	] as Item[],
	timezone: {
		title: 'Working across time zones',
		text: "I'm based in Jakarta (UTC+7) and work async-friendly: clear written updates, and progress made while you sleep. You wake up to something new to review.",
	},
	samplesTitle: 'Recent work',
	faqTitle: 'Common questions',
	faq: [
		{
			q: 'How much does a website cost?',
			a: 'It depends on the number of pages, how ready your content is, and any extra features. After a short brief, I send you a clear, fixed quote with no surprises.',
		},
		{ q: 'How long does it take?', a: 'Most company websites go live within 7 days once I have your content.' },
		{ q: 'Can I ask for changes?', a: 'Yes. Revisions are part of the process, and we refine the design together before launch.' },
		{
			q: 'What about hosting and the domain?',
			a: 'I can deploy to your existing domain or help you set one up. Static sites can usually be hosted at little or no cost.',
		},
		{ q: 'How does payment work?', a: 'Typically a deposit to start and the rest at launch. Details are in the quote.' },
	],
	quote: {
		title: "Let's build your website.",
		text: 'Send a few lines about your business and what you need.',
		subject: 'Website project inquiry',
		replyTime: '24 hours',
	},
	// Booking link (Cal.com / Calendly). Leave empty to hide the button.
	bookingUrl: '',
};
