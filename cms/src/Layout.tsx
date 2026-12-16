import { Briefcase, ChevronsUpDown, FileText, FolderKanban, Image, LayoutDashboard, LogOut, BookOpen, Moon, Sun, ExternalLink, Shapes, Tags, User, Wrench } from 'lucide-react';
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
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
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
	useSidebar,
} from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { api } from './api';
import { useTheme } from './useTheme';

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
		],
	},
];

const allItems = [{ to: '/', label: 'Dashboard' }, ...groups.flatMap((g) => g.items), { to: '/profile', label: 'Profile' }];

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

/** On phones the sidebar covers the page, so close it once a new page opens. */
function CloseSidebarOnNavigate() {
	const { pathname } = useLocation();
	const { setOpenMobile } = useSidebar();
	// setOpenMobile comes from useState, so it never changes.
	useEffect(() => setOpenMobile(false), [pathname, setOpenMobile]);
	return null;
}

function AccountMenu({ email }: { email: string }) {
	return (
		<SidebarMenu>
			<SidebarMenuItem>
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<SidebarMenuButton size="lg" aria-label={`Account menu: ${email}`}>
							<span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium uppercase">
								{email[0]}
							</span>
							<span className="truncate">{email}</span>
							<ChevronsUpDown className="ml-auto text-muted-foreground" />
						</SidebarMenuButton>
					</DropdownMenuTrigger>
					<DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width)">
						<DropdownMenuItem asChild>
							<Link to="/profile">
								<User />
								Profile
							</Link>
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem asChild>
							<a href="/cdn-cgi/access/logout">
								<LogOut />
								Sign out
							</a>
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}

export function Layout() {
	const [email, setEmail] = useState('');
	const { theme, toggle } = useTheme();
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
				<CloseSidebarOnNavigate />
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
										<span className="grid leading-tight">
											<span className="truncate font-semibold">Rahmat Tomy</span>
											<span className="truncate text-xs text-muted-foreground">Admin panel</span>
										</span>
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
					<SidebarFooter><AccountMenu email={email || 'Account'} /></SidebarFooter>
				</Sidebar>
				<SidebarInset id="main" className="bg-page">
					<header className="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
						<SidebarTrigger className="-ml-1" />
						<Separator orientation="vertical" className="mr-2 h-4! self-center!" />
						<Crumbs />
						<Button variant="ghost" size="icon-sm" className="ml-auto" onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
							{theme === 'dark' ? <Sun /> : <Moon />}
						</Button>
						<Button variant="outline" size="sm" asChild>
							<a href="/" target="_blank" rel="noreferrer">
								View site
								<ExternalLink />
							</a>
						</Button>
					</header>
					<div className="flex-1 p-4 md:p-8">
						<Outlet />
					</div>
				</SidebarInset>
				<Toaster theme={theme} position="bottom-right" />
			</SidebarProvider>
		</TooltipProvider>
	);
}
