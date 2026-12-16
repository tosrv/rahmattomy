import { useState } from 'react';

export type Theme = 'light' | 'dark';

/** The script in index.html sets the class before the first paint. The saved choice is shared with the public site. */
export function useTheme() {
	const [theme, setTheme] = useState<Theme>(() => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
	const toggle = () => {
		const next = theme === 'dark' ? 'light' : 'dark';
		document.documentElement.classList.toggle('dark', next === 'dark');
		try {
			localStorage.setItem('theme', next);
		} catch {
			// Storage can be blocked; the theme then lasts until the page reloads.
		}
		setTheme(next);
	};
	return { theme, toggle };
}
