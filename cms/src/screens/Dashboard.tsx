import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api';

type Counts = { draft: number; published: number; scheduled: number };
export type Stats = {
	projects: Counts;
	caseStudies: Counts;
	posts: Counts;
	experience: number;
	skills: number;
	recent: { type: 'project' | 'post' | 'experience'; id: number; title: string; updatedAt: string }[];
};

const recentPath = { project: '/projects', post: '/posts', experience: '/experience' };

export function Dashboard() {
	const [stats, setStats] = useState<Stats | null>(null);
	const [message, setMessage] = useState('');
	useEffect(() => {
		api<Stats>('GET', '/stats')
			.then(setStats)
			.catch((e: Error) => setMessage(e.message));
	}, []);

	if (message) return <p className="rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">{message}</p>;
	if (!stats) return <p className="text-sm text-neutral-500">Loading…</p>;

	const cards: [string, string, string][] = [
		['Projects', '/projects', describe(stats.projects)],
		['Posts', '/posts', describe(stats.posts)],
		['Case studies', '/case-studies', describe(stats.caseStudies)],
		['Experience', '/experience', `${stats.experience} entries`],
		['Skills', '/skills', `${stats.skills} skills`],
	];

	return (
		<div className="space-y-8">
			<h1 className="text-2xl font-bold">Dashboard</h1>
			<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{cards.map(([label, to, detail]) => (
					<li key={label} className="rounded-lg border border-neutral-200 bg-white p-4">
						<h2 className="font-semibold">{to ? <Link to={to} className="hover:underline">{label}</Link> : label}</h2>
						<p className="text-sm text-neutral-600">{detail}</p>
					</li>
				))}
			</ul>
			<section>
				<h2 className="mb-2 font-semibold">Recently edited</h2>
				{stats.recent.length === 0 ? (
					<p className="text-sm text-neutral-500">Nothing edited yet.</p>
				) : (
					<ul className="space-y-1 text-sm">
						{stats.recent.map((item) => (
							<li key={`${item.type}-${item.id}`}>
								<Link className="underline" to={`${recentPath[item.type]}/${item.id}`}>{item.title}</Link>{' '}
								<span className="text-neutral-500">({item.type}, {new Date(item.updatedAt).toLocaleString()})</span>
							</li>
						))}
					</ul>
				)}
			</section>
		</div>
	);
}

const describe = (c: Counts) => `${c.published} published, ${c.scheduled} scheduled, ${c.draft} drafts`;
