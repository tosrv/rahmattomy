import type { Column } from './form/ResourceList';
import type { FieldDef } from './form/fields';

export type Resource = {
	path: string;
	title: string;
	singular: string;
	fields: FieldDef[];
	columns: Column[];
	orderable?: boolean;
	/** Public address of an item, for items that have a page. */
	publicPath?: (slug: string) => string;
	/** Extra line in the delete confirmation. */
	deleteWarning?: string;
	/** Short forms open in a drawer over the list instead of on their own page. */
	drawer?: boolean;
};

const s = (v: unknown) => String(v ?? '');
const day = (v: unknown) => (v ? new Date(String(v)).toLocaleDateString() : '');

export const resources: Record<string, Resource> = {
	projects: {
		path: '/projects',
		title: 'Projects',
		singular: 'project',
		orderable: true,
		publicPath: (slug) => `/projects/${slug}/`,
		deleteWarning: 'Its case study and gallery are deleted too.',
		columns: [
			{ label: 'Title', value: (r) => s(r.title) },
			{ label: 'Year', value: (r) => s(r.year) },
		],
		fields: [
			{ kind: 'text', name: 'title', label: 'Title', required: true, max: 120 },
			{ kind: 'slug', name: 'slug', label: 'Slug', from: 'title', required: true, hint: 'Used in the address: /projects/slug/' },
			{ kind: 'text', name: 'subtitle', label: 'Subtitle', max: 160 },
			{ kind: 'textarea', name: 'description', label: 'Description', required: true, max: 2000 },
			{ kind: 'number', name: 'year', label: 'Year' },
			{ kind: 'category', name: 'categoryId', label: 'Category', categoryKind: 'project' },
			{ kind: 'list', name: 'tech', label: 'Tech' },
			{ kind: 'url', name: 'liveUrl', label: 'Live site', hint: 'https:// address' },
			{ kind: 'url', name: 'repoUrl', label: 'Repository', hint: 'https:// address' },
			{ kind: 'media', name: 'thumbnailId', label: 'Thumbnail' },
			{ kind: 'media', name: 'previewId', label: 'Animated preview' },
			{ kind: 'gallery', name: 'galleryIds', label: 'Gallery' },
			{ kind: 'checkbox', name: 'featured', label: 'Show on the home page' },
			{ kind: 'publish', name: 'publish', label: 'Publishing' },
			{ kind: 'seo', name: 'seo', label: 'Search and sharing' },
		],
	},
	experience: {
		path: '/experience',
		title: 'Experience',
		singular: 'experience',
		drawer: true,
		orderable: true,
		columns: [
			{ label: 'Position', value: (r) => s(r.position) },
			{ label: 'Company', value: (r) => s(r.company) },
			{ label: 'Period', value: (r) => `${s(r.startMonth)} to ${s(r.endMonth) || 'now'}` },
		],
		fields: [
			{ kind: 'text', name: 'position', label: 'Position', required: true, max: 120 },
			{ kind: 'text', name: 'company', label: 'Company', required: true, max: 120 },
			{ kind: 'text', name: 'employmentType', label: 'Employment type', max: 60 },
			{ kind: 'text', name: 'location', label: 'Location', required: true, max: 120 },
			{ kind: 'month', name: 'startMonth', label: 'Start', required: true },
			{ kind: 'month', name: 'endMonth', label: 'End', hint: 'Leave empty if you still work here.' },
			{ kind: 'markdown', name: 'description', label: 'Description' },
			{ kind: 'list', name: 'tech', label: 'Tech' },
		],
	},
	skills: {
		path: '/skills',
		title: 'Skills',
		singular: 'skill',
		drawer: true,
		orderable: true,
		columns: [
			{ label: 'Name', value: (r) => s(r.name) },
			{ label: 'Group', value: (r) => s(r.category) },
		],
		fields: [
			{ kind: 'text', name: 'name', label: 'Name', required: true, max: 60 },
			{ kind: 'text', name: 'category', label: 'Group', required: true, max: 60, hint: 'Skills with the same group are shown together.' },
			{ kind: 'text', name: 'label', label: 'Label', max: 60 },
		],
	},
	'case-studies': {
		path: '/case-studies',
		title: 'Case studies',
		singular: 'case study',
		publicPath: (slug) => `/case-studies/${slug}/`,
		columns: [
			{ label: 'Title', value: (r) => s(r.title) },
			{ label: 'Updated', value: (r) => day(r.updatedAt) },
		],
		fields: [
			{ kind: 'project', name: 'projectId', label: 'Project', required: true, hint: 'The case study is only public while this project is public.' },
			{ kind: 'text', name: 'title', label: 'Title', required: true, max: 160 },
			{ kind: 'slug', name: 'slug', label: 'Slug', from: 'title', required: true, hint: 'Used in the address: /case-studies/slug/' },
			{ kind: 'textarea', name: 'summary', label: 'Summary', required: true, max: 1000 },
			{ kind: 'media', name: 'coverId', label: 'Cover image', hint: 'Without one, the project thumbnail is used.' },
			{ kind: 'sections', name: 'sections', label: 'Sections' },
			{ kind: 'publish', name: 'publish', label: 'Publishing' },
			{ kind: 'seo', name: 'seo', label: 'Search and sharing' },
		],
	},
	posts: {
		path: '/posts',
		title: 'Posts',
		singular: 'post',
		publicPath: (slug) => `/blog/${slug}/`,
		columns: [
			{ label: 'Title', value: (r) => s(r.title) },
			{ label: 'Updated', value: (r) => day(r.updatedAt) },
		],
		fields: [
			{ kind: 'text', name: 'title', label: 'Title', required: true, max: 160 },
			{ kind: 'slug', name: 'slug', label: 'Slug', from: 'title', required: true, hint: 'Used in the address: /blog/slug/' },
			{ kind: 'textarea', name: 'excerpt', label: 'Excerpt', max: 300 },
			{ kind: 'markdown', name: 'markdown', label: 'Body' },
			{ kind: 'media', name: 'coverId', label: 'Cover image' },
			{ kind: 'category', name: 'categoryId', label: 'Category', categoryKind: 'post' },
			{ kind: 'tags', name: 'tagIds', label: 'Tags' },
			{ kind: 'checkbox', name: 'featured', label: 'Featured' },
			{ kind: 'publish', name: 'publish', label: 'Publishing' },
			{ kind: 'seo', name: 'seo', label: 'Search and sharing' },
		],
	},
	categories: {
		path: '/categories',
		title: 'Categories',
		singular: 'category',
		drawer: true,
		columns: [
			{ label: 'Name', value: (r) => s(r.name) },
			{ label: 'Used for', value: (r) => (r.kind === 'post' ? 'Posts' : 'Projects') },
		],
		fields: [
			{ kind: 'text', name: 'name', label: 'Name', required: true, max: 60 },
			{ kind: 'slug', name: 'slug', label: 'Slug', from: 'name', required: true },
			{ kind: 'select', name: 'kind', label: 'Used for', options: [{ value: 'project', label: 'Projects' }, { value: 'post', label: 'Posts' }] },
		],
	},
	tags: {
		path: '/tags',
		title: 'Tags',
		singular: 'tag',
		drawer: true,
		columns: [{ label: 'Name', value: (r) => s(r.name) }],
		fields: [
			{ kind: 'text', name: 'name', label: 'Name', required: true, max: 60 },
			{ kind: 'slug', name: 'slug', label: 'Slug', from: 'name', required: true },
		],
	},
};

export const profileFields: FieldDef[] = [
	{ kind: 'text', name: 'name', label: 'Name', required: true, max: 120 },
	{ kind: 'text', name: 'role', label: 'Role', required: true, max: 120 },
	{ kind: 'email', name: 'email', label: 'Contact email', required: true },
	{ kind: 'text', name: 'location', label: 'Location', required: true, max: 120 },
	{ kind: 'markdown', name: 'biography', label: 'Biography' },
	{ kind: 'media', name: 'imageId', label: 'Photo' },
	{ kind: 'url', name: 'resumeUrl', label: 'CV link', hint: 'https:// address or a path like /resume/cv.pdf' },
	{ kind: 'links', name: 'socialLinks', label: 'Social links' },
];
