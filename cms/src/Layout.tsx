import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { api } from './api';

const nav = [
	['/', 'Dashboard'],
	['/projects', 'Projects'],
	['/case-studies', 'Case studies'],
	['/experience', 'Experience'],
	['/skills', 'Skills'],
	['/posts', 'Posts'],
	['/media', 'Media'],
	['/categories', 'Categories'],
	['/tags', 'Tags'],
	['/profile', 'Profile'],
] as const;

export function Layout() {
	const [email, setEmail] = useState('');
	useEffect(() => {
		api<{ email: string }>('GET', '/me')
			.then((me) => setEmail(me.email))
			.catch(() => {});
	}, []);

	return (
		<div className="min-h-screen bg-neutral-50 text-neutral-900 md:flex">
			<a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2">
				Skip to content
			</a>
			<aside className="border-b border-neutral-200 bg-white p-4 md:min-h-screen md:w-56 md:border-r md:border-b-0">
				<p className="mb-4 font-bold">Portfolio CMS</p>
				<nav aria-label="CMS">
					<ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm md:flex-col">
						{nav.map(([to, label]) => (
							<li key={to}>
								<NavLink to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'font-semibold underline' : 'hover:underline')}>
									{label}
								</NavLink>
							</li>
						))}
					</ul>
				</nav>
				<div className="mt-6 space-y-1 text-xs text-neutral-500">
					{email && <p>{email}</p>}
					<a className="underline" href="/" target="_blank" rel="noreferrer">
						View site
					</a>
					{' · '}
					<a className="underline" href="/cdn-cgi/access/logout">
						Sign out
					</a>
				</div>
			</aside>
			<main id="main" className="flex-1 p-6 md:p-10">
				<Outlet />
			</main>
		</div>
	);
}
