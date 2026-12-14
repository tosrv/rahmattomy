import { Briefcase, FileText, FolderKanban, Image, LayoutDashboard, LogOut, BookOpen, ExternalLink, Shapes, Tags, User, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Separator } from '@/components/ui/separator';
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarInset,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider,
	SidebarTrigger,
} from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { api } from './api';

const groups = [
	{
		label: 'Content',
		items: [
			{ to: '/projects', label: 'Projects', icon: FolderKanban },
			{ to: '/case-studies', label: 'Case studies', icon: BookOpen },
			{ to: '/experience', label: 'Experience', icon: Briefcase },
			{ to: '/skills', label: 'Skills', icon: Wrench },
			{ to: '/posts', label: 'Posts', icon: FileText },
		],
	},
	{
		label: 'Library',
		items: [
			{ to: '/media', label: 'Media', icon: Image },
			{ to: '/categories', label: 'Categories', icon: Shapes },
			{ to: '/tags', label: 'Tags', icon: Tags },
			{ to: '/profile', label: 'Profile', icon: User },
		],
	},
];

const allItems = [{ to: '/', label: 'Dashboard' }, ...groups.flatMap((g) => g.items)];

function Crumbs() {
	const { pathname } = useLocation();
	const section = allItems.find((item) => item.to !== '/' && (pathname === item.to || pathname.startsWith(`${item.to}/`)));
	const rest = section ? pathname.slice(section.to.length + 1) : '';
	const page = rest === 'new' ? 'New' : rest ? 'Edit' : null;

	return (
		<Breadcrumb>
			<BreadcrumbList>
				{!section ? (
					<BreadcrumbItem>
						<BreadcrumbPage>Dashboard</BreadcrumbPage>
					</BreadcrumbItem>
				) : page ? (
					<>
						<BreadcrumbItem>
							<BreadcrumbLink asChild>
								<Link to={section.to}>{section.label}</Link>
							</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbPage>{page}</BreadcrumbPage>
						</BreadcrumbItem>
					</>
				) : (
					<BreadcrumbItem>
						<BreadcrumbPage>{section.label}</BreadcrumbPage>
					</BreadcrumbItem>
				)}
			</BreadcrumbList>
		</Breadcrumb>
	);
}

export function Layout() {
	const [email, setEmail] = useState('');
	const { pathname } = useLocation();
	useEffect(() => {
		api<{ email: string }>('GET', '/me')
			.then((me) => setEmail(me.email))
			.catch(() => {});
	}, []);

	const isActive = (to: string) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`));

	return (
		<TooltipProvider>
			<SidebarProvider>
				<a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-2">
					Skip to content
				</a>
				<Sidebar>
					<SidebarHeader>
						<SidebarMenu>
							<SidebarMenuItem>
								<SidebarMenuButton size="lg" asChild>
									<Link to="/">
										<span className="flex size-8 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">RT</span>
										<span className="font-semibold">Portfolio CMS</span>
									</Link>
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarHeader>
					<SidebarContent>
						<SidebarGroup>
							<SidebarGroupContent>
								<SidebarMenu>
									<SidebarMenuItem>
										<SidebarMenuButton asChild isActive={isActive('/')}>
											<NavLink to="/" end>
												<LayoutDashboard />
												<span>Dashboard</span>
											</NavLink>
										</SidebarMenuButton>
									</SidebarMenuItem>
								</SidebarMenu>
							</SidebarGroupContent>
						</SidebarGroup>
						{groups.map((group) => (
							<SidebarGroup key={group.label}>
								<SidebarGroupLabel>{group.label}</SidebarGroupLabel>
								<SidebarGroupContent>
									<SidebarMenu>
										{group.items.map(({ to, label, icon: Icon }) => (
											<SidebarMenuItem key={to}>
												<SidebarMenuButton asChild isActive={isActive(to)}>
													<NavLink to={to}>
														<Icon />
														<span>{label}</span>
													</NavLink>
												</SidebarMenuButton>
											</SidebarMenuItem>
										))}
									</SidebarMenu>
								</SidebarGroupContent>
							</SidebarGroup>
						))}
					</SidebarContent>
					<SidebarFooter>
						{email && <p className="truncate px-2 text-xs text-muted-foreground">{email}</p>}
						<SidebarMenu>
							<SidebarMenuItem>
								<SidebarMenuButton asChild>
									<a href="/" target="_blank" rel="noreferrer">
										<ExternalLink />
										<span>View site</span>
									</a>
								</SidebarMenuButton>
							</SidebarMenuItem>
							<SidebarMenuItem>
								<SidebarMenuButton asChild>
									<a href="/cdn-cgi/access/logout">
										<LogOut />
										<span>Sign out</span>
									</a>
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarFooter>
				</Sidebar>
				<SidebarInset id="main">
					<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
						<SidebarTrigger className="-ml-1" />
						<Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
						<Crumbs />
					</header>
					<div className="flex-1 p-4 md:p-8">
						<Outlet />
					</div>
				</SidebarInset>
				<Toaster position="bottom-right" />
			</SidebarProvider>
		</TooltipProvider>
	);
}
