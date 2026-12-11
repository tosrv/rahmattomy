import { useEffect, useState } from 'react';

type ApiStatus = 'checking' | 'ok' | 'unavailable';

export function App() {
	const [status, setStatus] = useState<ApiStatus>('checking');

	useEffect(() => {
		const controller = new AbortController();
		fetch('/api/public/health', { signal: controller.signal })
			.then((res) => setStatus(res.ok ? 'ok' : 'unavailable'))
			.catch(() => {
				if (!controller.signal.aborted) setStatus('unavailable');
			});
		return () => controller.abort();
	}, []);

	return (
		<main className="p-8">
			<h1 className="text-2xl font-bold">Portfolio CMS</h1>
			<p className="mt-2 text-neutral-600">API: {status}</p>
		</main>
	);
}
