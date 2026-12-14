import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ErrorAlert, LoadingRows, PageHeader } from '@/components/common';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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

	const cards: [string, string, number, string][] = stats
		? [
				['Projects', '/projects', stats.projects.published, describe(stats.projects)],
				['Posts', '/posts', stats.posts.published, describe(stats.posts)],
				['Case studies', '/case-studies', stats.caseStudies.published, describe(stats.caseStudies)],
				['Experience', '/experience', stats.experience, 'entries'],
				['Skills', '/skills', stats.skills, 'skills listed'],
			]
		: [];

	return (
		<div className="space-y-6">
			<PageHeader title="Dashboard" description="What is on the site right now." />
			{message && <ErrorAlert message={message} />}
			{!stats && !message && <LoadingRows rows={3} />}
			{stats && (
				<>
					<ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
						{cards.map(([label, to, value, detail]) => (
							<li key={label}>
								<Card className="h-full">
									<CardHeader>
										<CardDescription>
											<Link to={to} className="hover:underline">
												{label}
											</Link>
										</CardDescription>
										<CardTitle className="text-3xl tabular-nums">{value}</CardTitle>
									</CardHeader>
									<CardContent className="text-sm text-muted-foreground">{detail}</CardContent>
								</Card>
							</li>
						))}
					</ul>
					<Card>
						<CardHeader>
							<CardTitle>Recently edited</CardTitle>
						</CardHeader>
						<CardContent>
							{stats.recent.length === 0 ? (
								<p className="text-sm text-muted-foreground">Nothing edited yet.</p>
							) : (
								<ul className="divide-y">
									{stats.recent.map((item) => (
										<li key={`${item.type}-${item.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
											<Link className="font-medium hover:underline" to={`${recentPath[item.type]}/${item.id}`}>
												{item.title}
											</Link>
											<span className="text-muted-foreground">
												{item.type}, {new Date(item.updatedAt).toLocaleString()}
											</span>
										</li>
									))}
								</ul>
							)}
						</CardContent>
					</Card>
				</>
			)}
		</div>
	);
}

const describe = (c: Counts) => `published, plus ${c.scheduled} scheduled and ${c.draft} drafts`;
