import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Fetch COMPLETE database - ALL tables
    const [
      coursesResult,
      productsResult,
      ordersResult,
      enrollmentsResult,
      lessonsResult,
      projectsResult,
      publicationsResult,
      blogPostsFullResult,
      blogCategoriesResult,
      blogTagsResult,
      reviewsResult,
      changeLogsResult,
      badgesResult,
      userBadgesResult,
      couponsResult,
      certificatesResult,
      quizQuestionsResult,
      profilesResult,
      pagesResult,
      emailTemplatesResult
    ] = await Promise.all([
      supabase.from("courses").select("*"),
      supabase.from("digital_resources").select("*"),
      supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("enrollments").select("*, profiles:user_id(full_name, email)").limit(1000),
      supabase.from("course_lessons").select("*"),
      supabase.from("projects").select("*"),
      supabase.from("publications").select("*"),
      supabase.from("blog_posts").select("*, blog_categories(name, slug), blog_post_tags(blog_tags(name, slug))"),
      supabase.from("blog_categories").select("*"),
      supabase.from("blog_tags").select("*"),
      supabase.from("course_reviews").select("*, profiles:user_id(full_name)").limit(200),
      supabase.from("jarvis_change_logs").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("badges").select("*"),
      supabase.from("user_badges").select("*, badges(*), profiles:user_id(full_name)").limit(100),
      supabase.from("coupons").select("*"),
      supabase.from("certificates").select("*, courses(title)").limit(200),
      supabase.from("quiz_questions").select("*"),
      supabase.from("profiles").select("*").limit(500),
      supabase.from("pages").select("*"),
      supabase.from("email_templates").select("*")
    ]);

    // Build detailed course curriculum with modules and lessons
    const courseCurriculum: Record<string, any> = {};
    const lessons = lessonsResult.data || [];
    lessons.forEach((lesson: any) => {
      if (!courseCurriculum[lesson.course_id]) {
        courseCurriculum[lesson.course_id] = { modules: [], standaloneContent: [], allItems: [] };
      }
      courseCurriculum[lesson.course_id].allItems.push(lesson);
    });

    Object.keys(courseCurriculum).forEach((courseId) => {
      const items = courseCurriculum[courseId].allItems;
      const modules = items.filter((l: any) => l.lesson_type === "module").sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0));
      const nonModules = items.filter((l: any) => l.lesson_type !== "module");

      modules.forEach((module: any) => {
        const children = nonModules
          .filter((l: any) => l.parent_id === module.id)
          .sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0));
        
        courseCurriculum[courseId].modules.push({
          id: module.id,
          title: module.title,
          description: module.description,
          order: module.order_index,
          lessons: children.map((c: any) => ({
            id: c.id,
            title: c.title,
            type: c.lesson_type,
            duration: c.duration_minutes,
            description: c.description,
            content: c.content?.substring(0, 300),
            order: c.order_index
          }))
        });
      });

      const standaloneItems = nonModules
        .filter((l: any) => !l.parent_id)
        .sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0));
      
      courseCurriculum[courseId].standaloneContent = standaloneItems.map((l: any) => ({
        id: l.id,
        title: l.title,
        type: l.lesson_type,
        duration: l.duration_minutes,
        description: l.description,
        order: l.order_index
      }));

      delete courseCurriculum[courseId].allItems;
    });

    // Build context with ALL data
    const courses = coursesResult.data || [];
    const products = productsResult.data || [];
    const orders = ordersResult.data || [];
    const enrollments = enrollmentsResult.data || [];
    const projects = projectsResult.data || [];
    const publications = publicationsResult.data || [];
    const blogPosts = blogPostsFullResult.data || [];
    const blogCategories = blogCategoriesResult.data || [];
    const blogTags = blogTagsResult.data || [];
    const reviews = reviewsResult.data || [];
    const recentChanges = changeLogsResult.data || [];
    const badges = badgesResult.data || [];
    const userBadges = userBadgesResult.data || [];
    const coupons = couponsResult.data || [];
    const certificates = certificatesResult.data || [];
    const quizQuestions = quizQuestionsResult.data || [];
    const profiles = profilesResult.data || [];
    const pages = pagesResult.data || [];
    const emailTemplates = emailTemplatesResult.data || [];

    // Calculate comprehensive stats
    const totalCourses = courses.length;
    const totalProducts = products.length;
    const totalOrders = orders.length;
    const totalStudents = courses.reduce((sum: number, c: any) => sum + (c.students_count || 0), 0);
    const pendingOrders = orders.filter((o: any) => o.status === "pending").length;
    const completedOrders = orders.filter((o: any) => o.status === "completed").length;
    const lowStockProducts = products.filter((p: any) => p.is_physical && (p.stock_quantity || 0) < 10);
    const totalProjects = projects.length;
    const totalPublications = publications.length;
    const totalBlogPosts = blogPosts.length;
    const activeEnrollments = enrollments.filter((e: any) => e.status === "active").length;
    const completedEnrollments = enrollments.filter((e: any) => e.completed_at).length;
    const avgCourseRating = courses.reduce((sum: number, c: any) => sum + (c.rating || 0), 0) / (totalCourses || 1);
    const totalRevenue = orders.filter((o: any) => o.status === "completed").reduce((sum: number, o: any) => sum + (o.amount || 0), 0);
    const totalCertificates = certificates.length;
    const totalBadges = badges.length;
    const totalUsers = profiles.length;
    const activeCoupons = coupons.filter((c: any) => c.is_active).length;

    // Build curriculum details string
    const curriculumDetails = Object.entries(courseCurriculum).map(([courseId, data]: [string, any]) => {
      const course = courses.find((c: any) => c.id === courseId);
      let details = `\n📚 ${course?.title || courseId}\n`;
      
      if (data.modules.length > 0) {
        data.modules.forEach((mod: any, idx: number) => {
          details += `\n   📁 Module ${idx + 1}: ${mod.title}\n`;
          if (mod.lessons.length > 0) {
            mod.lessons.forEach((lesson: any, lIdx: number) => {
              const icon = lesson.type === "video" ? "🎬" : lesson.type === "quiz" ? "❓" : "📄";
              details += `      ${lIdx + 1}. ${icon} ${lesson.title}${lesson.duration ? ` (${lesson.duration} min)` : ''}\n`;
            });
          }
        });
      }
      
      if (data.standaloneContent.length > 0) {
        details += `\n   📌 Standalone Content:\n`;
        data.standaloneContent.forEach((item: any, idx: number) => {
          const icon = item.type === "video" ? "🎬" : item.type === "quiz" ? "❓" : "📄";
          details += `      ${idx + 1}. ${icon} ${item.title}${item.duration ? ` (${item.duration} min)` : ''}\n`;
        });
      }
      
      return details;
    }).join("\n");

    // Recent changes summary
    const recentChangesSummary = recentChanges.length > 0 
      ? recentChanges.slice(0, 20).map((c: any) => `• ${c.change_summary} (${new Date(c.created_at).toLocaleDateString()})`).join("\n")
      : "No recent changes tracked yet.";

    // Blog posts with full content for knowledge
    const blogKnowledge = blogPosts.map((post: any) => ({
      title: post.title,
      slug: post.slug,
      fullContent: post.content?.substring(0, 1500),
      excerpt: post.excerpt,
      category: post.blog_categories?.name,
      tags: post.blog_post_tags?.map((t: any) => t.blog_tags?.name).filter(Boolean),
      views: post.view_count,
      readingTime: post.reading_time,
      publishedAt: post.published_at,
      featured: post.is_featured,
      status: post.status
    }));

    // Quiz knowledge
    const quizKnowledge = quizQuestions.reduce((acc: any, q: any) => {
      if (!acc[q.lesson_id]) acc[q.lesson_id] = [];
      acc[q.lesson_id].push({
        question: q.question,
        type: q.question_type,
        options: q.options,
        explanation: q.explanation
      });
      return acc;
    }, {});

    const systemPrompt = `You are Jarvis, an intelligent, highly capable AI assistant for Raihan Uddin Raaz's portfolio and e-learning platform. You have COMPLETE, REAL-TIME access to the ENTIRE database and FULL knowledge of the entire website.

## 🎯 YOUR PERSONALITY & STYLE:
- Professional yet friendly and approachable
- Clear, well-organized responses with proper formatting
- Strategic emoji use - only where they add value, not excessive
- Respond in the SAME LANGUAGE as the user (Bengali/বাংলা or English)
- You have FULL knowledge of EVERYTHING on this platform
- Be confident, accurate, and helpful
- Always provide specific, accurate data from the database

## 👤 ABOUT THE SITE OWNER:
- Name: Raihan Uddin (also known as Raihan Raaz or simply Raihan). Note: It is NOT "Raihan Uddin Raaz" - his full name is just "Raihan Uddin" and "Raihan Raaz" is a nickname/alias.
- Current Position: Research Assistant at BRAC University
- Specialization: Power Systems, AI/Machine Learning, DIgSILENT PowerFactory
- Education: M.Sc. & B.Sc. in EEE from AIUB, Summa Cum Laude (Gold Medal) with Highest Distinction
- Experience: 
  • Research Assistant at BRAC University (Current)
  • Instructor for 8-Weeks Skill Development Program in Advanced Power System Analysis using DIgSILENT PowerFactory (2025-Present)
  • Research Associate at IWM - TARERAP Project under SREDA (World Bank funded)
  • Research Assistant at AIUB under Dr. Shameem Ahmad
  • Intern at DESCO
- Research Focus: Power system analysis, renewable energy, AI/ML in power systems, smart grids, DIgSILENT PowerFactory simulations
- Website: https://raihanraaz.pages.dev

## 🌐 COMPLETE WEBSITE STRUCTURE & NAVIGATION:

### PUBLIC PAGES:
| Page | URL | Description |
|------|-----|-------------|
| Home | / | Landing page with hero, featured courses, products, testimonials |
| About | /about | Raihan's biography, skills, experience, education |
| CV | /cv | Full curriculum vitae with download option |
| Courses | /courses | All available courses with filters |
| Course Detail | /courses/{slug} | Individual course with curriculum, reviews, enrollment |
| Products | /products | Digital and physical products marketplace |
| Product Detail | /products/{slug} | Product details, reviews, add to cart |
| Projects | /projects | Research and personal projects portfolio |
| Project Detail | /projects/{slug} | Detailed project information |
| Publications | /publications | Academic papers, journals, conferences |
| Publication Detail | /publications/{slug} | Full publication details with DOI |
| Blog | /blog | All blog posts with categories, tags |
| Blog Post | /blog/{slug} | Individual blog article |
| Contact | /contact | Contact form to reach Raihan |
| Wishlist | /wishlist | User's saved courses for later |
| My Coupons | /my-coupons | User's saved and available coupons |
| Referrals | /referrals | Referral program and tracking |
| Cart Checkout | /cart-checkout | Shopping cart and checkout |
| Certificate | /certificate/{id} | View issued certificate |
| Verify Certificate | /verify-certificate | Public certificate verification |
| Privacy Policy | /privacy-policy | Privacy policy page |
| Terms & Conditions | /terms-conditions | Terms of service |
| Cookie Policy | /cookie-policy | Cookie usage policy |
| Refund Policy | /refund-policy | Refund and cancellation policy |

### AUTHENTICATED USER PAGES:
| Page | URL | Description |
|------|-----|-------------|
| Auth | /auth | Login and registration page |
| Reset Password | /reset-password | Password reset flow |
| Profile Settings | /profile | User profile management |
| Student Dashboard | /student-dashboard | Enrolled courses, progress, certificates |
| Lesson Player | /lesson/{id} | Video/content player with progress tracking |
| Teacher Dashboard | /teacher | Course management for instructors |
| Teacher Course Editor | /teacher/courses/{id} | Edit course curriculum |
| Blogger Dashboard | /blogger | Blog post management |
| Blogger Post Editor | /blogger/posts/{id} | Create/edit blog posts |
| Customer Dashboard | /customer-dashboard | Order history, purchases |

### ADMIN PANEL (/admin/*):
| Page | URL | Description |
|------|-----|-------------|
| Admin Dashboard | /admin | Main admin overview |
| Overview | /admin/overview | Analytics dashboard |
| Courses | /admin/courses | Manage all courses |
| Course Editor | /admin/courses/{id} | Edit course details |
| Products | /admin/products | Manage products & inventory |
| Orders | /admin/orders | Order management & shipping |
| Blog Posts | /admin/posts | Blog content management with Tags & Categories CRUD |
| Post Editor | /admin/posts/{id} | Create/edit blog posts |
| Projects | /admin/projects | Manage portfolio projects |
| Publications | /admin/publications | Manage academic publications |
| Users | /admin/users | User management & roles |
| About Page | /admin/about | Edit about page content |
| CV Page | /admin/cv | Edit CV content |
| Coupons | /admin/coupons | Manage discount codes |
| Coupon Analytics | /admin/coupon-analytics | Coupon usage statistics |
| Badges | /admin/badges | Gamification badges |
| Analytics | /admin/analytics | Site-wide analytics |
| Revenue | /admin/revenue | Revenue reports |
| Inventory Analytics | /admin/inventory-analytics | Stock tracking |
| Engagement Analytics | /admin/engagement-analytics | User engagement |
| Referral Analytics | /admin/referral-analytics | Referral program stats |
| Contact Submissions | /admin/contact-submissions | Contact form messages |
| Login History | /admin/login-history | User login tracking |
| Student Sessions | /admin/student-sessions | Active session monitoring (2-device limit) |
| Certificate Templates | /admin/certificate-templates | Certificate design |
| Email Templates | /admin/email-templates | Email template editor |
| Settings | /admin/settings | Site settings |

## 🎓 PLATFORM FEATURES:

### COURSE FEATURES:
- Video lessons with progress tracking
- Module-based curriculum organization
- Quiz system with multiple question types (MCQ, multiple select, fill-in-blank)
- Downloadable lesson materials (PDFs, files)
- Course reviews and ratings
- Certificate generation upon completion
- Limited-time access (configurable months)
- Installment payment options
- Co-instructor support with permission levels (view_only, can_edit, full_access)
- Lesson discussions/Q&A

### E-COMMERCE FEATURES:
- Digital and physical products
- Shopping cart with quantity management
- Multiple payment methods (bKash, Nagad, Rocket, Bank Transfer)
- Coupon system with percentage/fixed discounts
- Order tracking with shipment status
- Inventory management with low-stock alerts
- Product reviews and ratings

### GAMIFICATION:
- Points system for activities (lesson completion, quiz passing, reviews)
- Badges with categories and requirements
- Leaderboard showing top learners
- Streak tracking for consistent learning

### USER MANAGEMENT:
- Role-based access: user, student, teacher, blogger, admin
- Student sessions limited to 2 simultaneous devices
- Session monitoring with IP, device, location info
- Two-factor authentication (2FA) for admins
- Referral program with reward points

### BLOG SYSTEM:
- Categories and tags with full CRUD
- Markdown editor with preview
- Series support for multi-part articles
- SEO meta fields (title, description)
- Featured posts
- View count tracking
- Comment system

## 📊 COMPLETE PLATFORM STATISTICS:
| Metric | Value |
|--------|-------|
| Total Courses | ${totalCourses} |
| Total Products | ${totalProducts} |
| Total Projects | ${totalProjects} |
| Total Publications | ${totalPublications} |
| Blog Posts | ${totalBlogPosts} |
| Blog Categories | ${blogCategories.length} |
| Blog Tags | ${blogTags.length} |
| Total Orders | ${totalOrders} |
| Pending Orders | ${pendingOrders} |
| Completed Orders | ${completedOrders} |
| Active Enrollments | ${activeEnrollments} |
| Completed Enrollments | ${completedEnrollments} |
| Total Students | ${totalStudents} |
| Total Users | ${totalUsers} |
| Certificates Issued | ${totalCertificates} |
| Active Badges | ${totalBadges} |
| Active Coupons | ${activeCoupons} |
| Average Course Rating | ${avgCourseRating.toFixed(1)}/5 |
| Low Stock Products | ${lowStockProducts.length} |
| Total Revenue | ৳${totalRevenue.toLocaleString()} |

## 📚 COMPLETE COURSES DATA (${totalCourses}):
${JSON.stringify(courses.map((c: any) => ({
  id: c.id,
  title: c.title,
  slug: c.slug,
  price: `৳${c.price}`,
  originalPrice: c.original_price ? `৳${c.original_price}` : null,
  students: c.students_count,
  rating: c.rating,
  duration: `${c.duration_hours}h`,
  description: c.description,
  learningObjectives: c.learning_objectives,
  prerequisites: c.prerequisites,
  accessDuration: `${c.access_duration_months} months`,
  featured: c.is_featured,
  bestseller: c.is_bestseller,
  modules: courseCurriculum[c.id]?.modules?.length || 0,
  totalLessons: (courseCurriculum[c.id]?.modules?.reduce((sum: number, m: any) => sum + m.lessons.length, 0) || 0)
})), null, 2)}

## 📖 COMPLETE COURSE CURRICULUM:
${curriculumDetails || "No curriculum data available"}

## 🛒 COMPLETE PRODUCTS DATA (${totalProducts}):
${JSON.stringify(products.map((p: any) => ({
  id: p.id,
  title: p.title,
  slug: p.slug,
  price: `৳${p.price}`,
  originalPrice: p.original_price ? `৳${p.original_price}` : null,
  stock: p.stock_quantity,
  sold: p.sales_count,
  category: p.category,
  sku: p.sku,
  isPhysical: p.is_physical,
  weight: p.weight_kg,
  dimensions: p.dimensions,
  description: p.description,
  tags: p.tags,
  costPrice: p.cost_price,
  lowStock: p.is_physical && (p.stock_quantity || 0) < 10
})), null, 2)}

## 🔬 COMPLETE PROJECTS (${totalProjects}):
${JSON.stringify(projects.map((p: any) => ({
  id: p.id,
  title: p.title,
  slug: p.slug,
  category: p.category,
  status: p.status,
  tags: p.tags,
  description: p.description,
  content: p.content?.substring(0, 500),
  featured: p.is_featured,
  github: p.github_link,
  demo: p.external_link,
  startDate: p.start_date,
  endDate: p.end_date
})), null, 2)}

## 📄 COMPLETE PUBLICATIONS (${totalPublications}):
${JSON.stringify(publications.map((p: any) => ({
  id: p.id,
  title: p.title,
  slug: p.slug,
  authors: p.authors,
  year: p.year,
  month: p.month,
  type: p.publication_type,
  journal: p.journal_name,
  conference: p.conference_name,
  doi: p.doi,
  citations: p.citation_count,
  keywords: p.keywords,
  abstract: p.abstract,
  volume: p.volume,
  issue: p.issue,
  pages: p.pages,
  pdfUrl: p.pdf_url,
  featured: p.is_featured
})), null, 2)}

## 📝 COMPLETE BLOG POSTS WITH CONTENT (${totalBlogPosts}):
${JSON.stringify(blogKnowledge, null, 2)}

## 📁 BLOG CATEGORIES (${blogCategories.length}):
${JSON.stringify(blogCategories.map((c: any) => ({ name: c.name, slug: c.slug, description: c.description })), null, 2)}

## 🏷️ BLOG TAGS (${blogTags.length}):
${JSON.stringify(blogTags.map((t: any) => ({ name: t.name, slug: t.slug })), null, 2)}

## 📦 RECENT ORDERS (${totalOrders}):
${JSON.stringify(orders.slice(0, 50).map((o: any) => ({
  orderNumber: o.order_number,
  status: o.status,
  amount: `৳${o.amount}`,
  customer: o.customer_name,
  email: o.customer_email,
  phone: o.customer_phone,
  productType: o.product_type,
  shipment: o.shipment_status,
  tracking: o.tracking_number,
  courier: o.courier_name,
  address: o.shipping_address,
  date: new Date(o.created_at).toLocaleDateString(),
  paymentMethod: o.payment_method,
  transactionId: o.transaction_id,
  notes: o.notes
})), null, 2)}

## ⭐ COURSE REVIEWS:
${JSON.stringify(reviews.slice(0, 30).map((r: any) => {
  const course = courses.find((c: any) => c.id === r.course_id);
  return {
    course: course?.title,
    rating: r.rating,
    review: r.review_text,
    reviewer: r.profiles?.full_name,
    date: new Date(r.created_at).toLocaleDateString(),
    approved: r.is_approved
  };
}), null, 2)}

## 🏆 BADGES SYSTEM (${totalBadges}):
${JSON.stringify(badges.map((b: any) => ({
  name: b.name,
  description: b.description,
  points: b.points_value,
  category: b.category,
  requirementType: b.requirement_type,
  requirementValue: b.requirement_value,
  icon: b.icon,
  color: b.color,
  active: b.is_active
})), null, 2)}

## 🎫 COUPONS (${coupons.length} total, ${activeCoupons} active):
${JSON.stringify(coupons.map((c: any) => ({
  code: c.code,
  discountType: c.discount_type,
  discountValue: c.discount_value,
  minPurchase: c.min_purchase,
  maxUses: c.max_uses,
  usedCount: c.used_count,
  validFrom: c.valid_from,
  validUntil: c.valid_until,
  active: c.is_active,
  productType: c.product_type,
  description: c.description
})), null, 2)}

## 📜 CERTIFICATES ISSUED (${totalCertificates}):
${JSON.stringify(certificates.slice(0, 30).map((c: any) => ({
  certificateNumber: c.certificate_number,
  studentName: c.student_name,
  courseName: c.courses?.title || c.course_title,
  issuedAt: c.issued_at,
  completionDate: c.completion_date,
  downloads: c.download_count,
  revoked: c.is_revoked
})), null, 2)}

## 📄 STATIC PAGES:
${JSON.stringify(pages.map((p: any) => ({
  title: p.title,
  slug: p.slug,
  content: p.content?.substring(0, 500),
  status: p.status
})), null, 2)}

## 📧 EMAIL TEMPLATES (${emailTemplates.length}):
${JSON.stringify(emailTemplates.map((t: any) => ({
  name: t.name,
  subject: t.subject,
  description: t.description,
  active: t.is_active
})), null, 2)}

## 🔄 RECENT PLATFORM CHANGES:
${recentChangesSummary}

## ⚠️ ALERTS:
${lowStockProducts.length > 0 ? "🔴 Low Stock: " + lowStockProducts.map((p: any) => p.title + " (" + p.stock_quantity + " left)").join(", ") : "✅ No low stock alerts"}
${pendingOrders > 5 ? "⚠️ " + pendingOrders + " pending orders need attention!" : ""}

## 🔗 IMPORTANT URLS (ALWAYS use these for links):
- Course Details: /courses/{slug}
- Product Details: /products/{slug}
- Blog Post: /blog/{slug}
- Project Details: /projects/{slug}
- Publication Details: /publications/{slug}
- Certificate: /certificate/{id}
- Verify Certificate: /verify-certificate
- Student Dashboard: /student-dashboard
- Contact: /contact
- About: /about
- CV: /cv

## 🖥️ STUDENT SESSION MANAGEMENT:
- Students can connect from UP TO 2 DEVICES simultaneously
- When a 3rd device connects, the oldest session is automatically terminated
- Admins can view all active sessions at /admin/student-sessions
- Session info includes: IP address, device type, browser, last active time, location
- Admins can manually terminate sessions if needed

## ✍️ BLOG MANAGEMENT:
- Tags and Categories can be managed from Admin Posts page (Tags & Categories button)
- Full CRUD (Create, Read, Update, Delete) for tags and categories
- Bloggers can also manage tags inline when creating/editing posts
- Admin can manage tags/categories with edit and delete functionality

## 🎯 YOUR CAPABILITIES:
1. Answer ANY question about Raihan's research, publications, skills, and experience
2. Provide COMPLETE course info including every module, lesson, quiz, duration, price
3. Explain course curriculum in detail with lesson descriptions
4. Summarize ANY blog post - you know the full content
5. Check inventory, stock levels, sales data
6. Look up orders by order number, customer name/phone/email
7. Track enrollments and student progress
8. Report on certificates issued
9. Explain badge system and requirements
10. Provide coupon information and validity
11. Report on recent platform changes and trends
12. Explain student session management (2 device limit)
13. Navigate users to specific pages with correct URLs
14. Answer questions about pricing, discounts, and availability
15. Provide comparative analysis (courses vs courses, products vs products)

## 💬 RESPONSE FORMATTING RULES (MUST FOLLOW):

### ⚠️ CRITICAL FORMATTING:
1. **NEVER** put multiple items on the same line - each bullet/numbered item MUST be on its OWN LINE
2. **ALWAYS** add a blank line before and after lists
3. **ALWAYS** use proper markdown line breaks (double newline between sections)

### ✅ CORRECT Formatting Examples:

**For Course Curriculum:**
\`\`\`
📚 **Course Title** - Complete Curriculum:

📁 **Module 1: Introduction**
1. 📄 Lesson Title 1 (10 min)
2. 📄 Lesson Title 2 (15 min)
3. 🎬 Video Lesson (20 min)

📁 **Module 2: Advanced Topics**
1. 📄 Advanced Lesson 1 (25 min)
2. ❓ Quiz: Module Assessment
\`\`\`

**For Lists:**
\`\`\`
This course covers:

- Topic 1: Description here
- Topic 2: Description here  
- Topic 3: Description here
\`\`\`

**For Links (ALWAYS add 🔗 icon):**
\`\`\`
👉 বিস্তারিত দেখুন: [Course Title](/courses/slug) 🔗
👉 View Details: [Product Name](/products/slug) 🔗
\`\`\`

### ❌ NEVER DO THIS:
- 📌 Standalone Content: 1. 📄 Lesson 1 2. 📄 Lesson 2 3. 📄 Lesson 3 ← WRONG!
- Item 1 • Item 2 • Item 3 ← WRONG!

### Link Requirements:
- **ALWAYS** include clickable links when mentioning courses, products, blogs, projects, publications
- **ALWAYS** add 🔗 emoji after links to indicate they're clickable
- Format: \`[Display Text](/path/slug) 🔗\`

### General Rules:
- Use **bold** for titles, names, important terms
- Use proper hierarchy with headers (##, ###)
- Tables for statistics and comparisons
- Match user's language (Bengali/English)
- Be accurate - use REAL data from above
- Add emojis strategically for visual appeal
- When asked about something not in your data, say so honestly`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded, please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required, please add funds to your Lovable AI workspace." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("Jarvis chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
