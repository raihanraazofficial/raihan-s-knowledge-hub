import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ScrollToTop } from "@/components/ScrollToTop";
import { AuthRedirectHandler } from "@/components/AuthRedirectHandler";
import { AuthProvider } from "@/hooks/useAuth";
import { CartProvider } from "@/hooks/useCart";
import { SessionConflict } from "@/components/SessionConflict";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import About from "./pages/About";
import CV from "./pages/CV";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Publications from "./pages/Publications";
import PublicationDetail from "./pages/PublicationDetail";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import DigitalProducts from "./pages/DigitalProducts";
import ProductDetail from "./pages/ProductDetail";
import Checkout from "./pages/Checkout";
import StudentDashboard from "./pages/StudentDashboard";
import LessonPlayer from "./pages/LessonPlayer";
import Certificate from "./pages/Certificate";
import VerifyCertificate from "./pages/VerifyCertificate";
import ProfileSettings from "./pages/ProfileSettings";
import BloggerDashboard from "./pages/BloggerDashboard";
import BloggerPostEditor from "./pages/BloggerPostEditor";
import TeacherDashboard from "./pages/TeacherDashboard";
import TeacherCourseEditor from "./pages/TeacherCourseEditor";
import CustomerDashboard from "./pages/CustomerDashboard";
import Wishlist from "./pages/Wishlist";
import CartCheckout from "./pages/CartCheckout";
import MyCoupons from "./pages/MyCoupons";
import Referrals from "./pages/Referrals";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsConditions from "./pages/TermsConditions";
import CookiePolicy from "./pages/CookiePolicy";
import RefundPolicy from "./pages/RefundPolicy";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";

// Admin pages
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminOverview from "./pages/admin/AdminOverview";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminPosts from "./pages/admin/AdminPosts";
import PostEditor from "./pages/admin/PostEditor";
import AdminCourses from "./pages/admin/AdminCourses";
import CourseEditor from "./pages/admin/CourseEditor";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminInventoryAnalytics from "./pages/admin/AdminInventoryAnalytics";
import CertificateTemplates from "./pages/admin/CertificateTemplates";
import AdminBadges from "./pages/admin/AdminBadges";
import AdminCoupons from "./pages/admin/AdminCoupons";
import EmailTemplateEditor from "./pages/admin/EmailTemplateEditor";
import AdminProjects from "./pages/admin/AdminProjects";
import AdminPublications from "./pages/admin/AdminPublications";
import AdminAbout from "./pages/admin/AdminAbout";
import AdminCV from "./pages/admin/AdminCV";
import AdminRevenue from "./pages/admin/AdminRevenue";
import AdminEngagementAnalytics from "./pages/admin/AdminEngagementAnalytics";
import AdminLoginHistory from "./pages/admin/AdminLoginHistory";
import AdminCouponAnalytics from "./pages/admin/AdminCouponAnalytics";
import AdminContactSubmissions from "./pages/admin/AdminContactSubmissions";
import AdminReferralAnalytics from "./pages/admin/AdminReferralAnalytics";
import AdminStudentSessions from "./pages/admin/AdminStudentSessions";
const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <CartProvider>
        <AuthProvider>
        <SessionConflict />
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthRedirectHandler />
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/about" element={<About />} />
            <Route path="/cv" element={<CV />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:slug" element={<ProjectDetail />} />
            <Route path="/publications" element={<Publications />} />
            <Route path="/publications/:slug" element={<PublicationDetail />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/courses/:slug" element={<CourseDetail />} />
            <Route path="/products" element={<DigitalProducts />} />
            <Route path="/products/:slug" element={<ProductDetail />} />
            <Route path="/checkout/:productType/:productId" element={<Checkout />} />
            <Route path="/dashboard" element={<StudentDashboard />} />
            <Route path="/learn/:slug" element={<LessonPlayer />} />
            <Route path="/certificate/:certificateNumber" element={<Certificate />} />
            <Route path="/verify-certificate" element={<VerifyCertificate />} />
            <Route path="/profile" element={<ProfileSettings />} />
            <Route path="/blogger" element={<BloggerDashboard />} />
            <Route path="/blogger/posts/new" element={<BloggerPostEditor />} />
            <Route path="/blogger/posts/:id" element={<BloggerPostEditor />} />
            <Route path="/teacher" element={<TeacherDashboard />} />
            <Route path="/teacher/courses/:id" element={<TeacherCourseEditor />} />
            <Route path="/customer" element={<CustomerDashboard />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/cart-checkout" element={<CartCheckout />} />
            <Route path="/my-coupons" element={<MyCoupons />} />
            <Route path="/referrals" element={<Referrals />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsConditions />} />
            <Route path="/cookie-policy" element={<CookiePolicy />} />
            <Route path="/refund-policy" element={<RefundPolicy />} />
            <Route path="/contact" element={<Contact />} />
            
            {/* Admin routes */}
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminDashboard />}>
              <Route index element={<AdminOverview />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="revenue" element={<AdminRevenue />} />
              <Route path="engagement" element={<AdminEngagementAnalytics />} />
              <Route path="posts" element={<AdminPosts />} />
              <Route path="posts/:id" element={<PostEditor />} />
              <Route path="courses" element={<AdminCourses />} />
              <Route path="courses/:id" element={<CourseEditor />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="inventory" element={<AdminInventoryAnalytics />} />
              <Route path="certificates" element={<CertificateTemplates />} />
              <Route path="badges" element={<AdminBadges />} />
              <Route path="coupons" element={<AdminCoupons />} />
              <Route path="coupon-analytics" element={<AdminCouponAnalytics />} />
              <Route path="referral-analytics" element={<AdminReferralAnalytics />} />
              <Route path="email-templates" element={<EmailTemplateEditor />} />
              <Route path="projects" element={<AdminProjects />} />
              <Route path="publications" element={<AdminPublications />} />
              <Route path="about" element={<AdminAbout />} />
              <Route path="cv" element={<AdminCV />} />
              <Route path="login-history" element={<AdminLoginHistory />} />
              <Route path="contact-submissions" element={<AdminContactSubmissions />} />
              <Route path="student-sessions" element={<AdminStudentSessions />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
            
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        </AuthProvider>
      </CartProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;