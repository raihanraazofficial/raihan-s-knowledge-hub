import { 
  LayoutDashboard, 
  Users, 
  ShoppingCart, 
  BarChart3, 
  BookOpen,
  FileText,
  Package,
  Settings,
  Award,
  Trophy,
  Ticket,
  FolderOpen,
  GraduationCap,
  Mail,
  User,
  FileUser,
  TrendingUp,
  Activity,
  History,
  Gift,
  MessageSquare,
  Monitor,
  ExternalLink,
  Home
} from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

const mainNavItems = [
  { title: 'Overview', url: '/admin', icon: LayoutDashboard },
  { title: 'Analytics', url: '/admin/analytics', icon: BarChart3 },
  { title: 'Revenue', url: '/admin/revenue', icon: TrendingUp },
  { title: 'Engagement', url: '/admin/engagement', icon: Activity },
];

const managementItems = [
  { title: 'Users', url: '/admin/users', icon: Users },
  { title: 'Orders', url: '/admin/orders', icon: ShoppingCart },
  { title: 'Courses', url: '/admin/courses', icon: BookOpen, visitUrl: '/courses' },
  { title: 'Blog Posts', url: '/admin/posts', icon: FileText, visitUrl: '/blog' },
  { title: 'Products', url: '/admin/products', icon: Package, visitUrl: '/products' },
  { title: 'Inventory', url: '/admin/inventory', icon: TrendingUp },
  { title: 'Certificates', url: '/admin/certificates', icon: Award },
  { title: 'Badges', url: '/admin/badges', icon: Trophy },
  { title: 'Coupons', url: '/admin/coupons', icon: Ticket },
  { title: 'Coupon Analytics', url: '/admin/coupon-analytics', icon: BarChart3 },
  { title: 'Referral Analytics', url: '/admin/referral-analytics', icon: Gift },
];

const contentItems = [
  { title: 'Projects', url: '/admin/projects', icon: FolderOpen, visitUrl: '/projects' },
  { title: 'Publications', url: '/admin/publications', icon: GraduationCap, visitUrl: '/publications' },
  { title: 'About Page', url: '/admin/about', icon: User, visitUrl: '/about' },
  { title: 'CV Page', url: '/admin/cv', icon: FileUser, visitUrl: '/cv' },
];

const settingsItems = [
  { title: 'Contact Messages', url: '/admin/contact-submissions', icon: MessageSquare, visitUrl: '/contact' },
  { title: 'Student Sessions', url: '/admin/student-sessions', icon: Monitor },
  { title: 'Login History', url: '/admin/login-history', icon: History },
  { title: 'Email Templates', url: '/admin/email-templates', icon: Mail },
  { title: 'Settings', url: '/admin/settings', icon: Settings },
];

export function AdminSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';

  const linkClassName = "flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors";
  const activeLinkClassName = "bg-sidebar-accent text-sidebar-accent-foreground font-medium";
  const hoverClassName = "hover:bg-sidebar-accent/50";

  const renderMenuItem = (item: { title: string; url: string; icon: any; visitUrl?: string }, isEnd?: boolean) => (
    <SidebarMenuItem key={item.title}>
      <div className="flex items-center w-full">
        <SidebarMenuButton asChild className="flex-1">
          <NavLink 
            to={item.url} 
            end={isEnd}
            className={`${linkClassName} ${hoverClassName}`}
            activeClassName={activeLinkClassName}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="flex-1">{item.title}</span>}
          </NavLink>
        </SidebarMenuButton>
        {!collapsed && item.visitUrl && (
          <a
            href={item.visitUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50 transition-colors"
            title={`Visit ${item.title} page`}
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </SidebarMenuItem>
  );

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        {/* Quick Visit Home */}
        {!collapsed && (
          <SidebarGroup>
            <SidebarGroupContent>
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors text-sm font-medium"
              >
                <Home className="h-4 w-4" />
                <span>Visit Website</span>
                <ExternalLink className="h-3.5 w-3.5 ml-auto" />
              </a>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        <SidebarGroup>
          <SidebarGroupLabel>Dashboard</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => renderMenuItem(item, item.url === '/admin'))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Management</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {managementItems.map((item) => renderMenuItem(item))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Content</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {contentItems.map((item) => renderMenuItem(item))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>System</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {settingsItems.map((item) => renderMenuItem(item))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}