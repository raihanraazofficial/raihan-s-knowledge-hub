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
  Monitor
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

const mainNavItems = [
  { title: 'Overview', url: '/admin', icon: LayoutDashboard },
  { title: 'Analytics', url: '/admin/analytics', icon: BarChart3 },
  { title: 'Revenue', url: '/admin/revenue', icon: TrendingUp },
  { title: 'Engagement', url: '/admin/engagement', icon: Activity },
];

const managementItems = [
  { title: 'Users', url: '/admin/users', icon: Users },
  { title: 'Orders', url: '/admin/orders', icon: ShoppingCart },
  { title: 'Courses', url: '/admin/courses', icon: BookOpen },
  { title: 'Blog Posts', url: '/admin/posts', icon: FileText },
  { title: 'Products', url: '/admin/products', icon: Package },
  { title: 'Inventory', url: '/admin/inventory', icon: TrendingUp },
  { title: 'Certificates', url: '/admin/certificates', icon: Award },
  { title: 'Badges', url: '/admin/badges', icon: Trophy },
  { title: 'Coupons', url: '/admin/coupons', icon: Ticket },
  { title: 'Coupon Analytics', url: '/admin/coupon-analytics', icon: BarChart3 },
  { title: 'Referral Analytics', url: '/admin/referral-analytics', icon: Gift },
];

const contentItems = [
  { title: 'Projects', url: '/admin/projects', icon: FolderOpen },
  { title: 'Publications', url: '/admin/publications', icon: GraduationCap },
  { title: 'About Page', url: '/admin/about', icon: User },
  { title: 'CV Page', url: '/admin/cv', icon: FileUser },
];

const settingsItems = [
  { title: 'Contact Messages', url: '/admin/contact-submissions', icon: MessageSquare },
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

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Dashboard</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.url} 
                      end={item.url === '/admin'}
                      className={`${linkClassName} ${hoverClassName}`}
                      activeClassName={activeLinkClassName}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Management</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {managementItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.url}
                      className={`${linkClassName} ${hoverClassName}`}
                      activeClassName={activeLinkClassName}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Content</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {contentItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.url}
                      className={`${linkClassName} ${hoverClassName}`}
                      activeClassName={activeLinkClassName}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>System</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {settingsItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.url}
                      className={`${linkClassName} ${hoverClassName}`}
                      activeClassName={activeLinkClassName}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
