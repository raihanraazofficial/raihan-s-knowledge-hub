import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface UserContext {
  isLoggedIn: boolean;
  userId?: string;
  userName?: string;
  userEmail?: string;
  roles: string[];
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, userContext } = await req.json() as { messages: any[]; userContext?: UserContext };
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Determine user role
    const isAdmin = userContext?.roles?.includes('admin') || false;
    const isTeacher = userContext?.roles?.includes('teacher') || false;
    const isStudent = userContext?.roles?.includes('student') || false;
    const isBlogger = userContext?.roles?.includes('blogger') || false;
    const isLoggedIn = userContext?.isLoggedIn || false;
    const userId = userContext?.userId;
    const userName = userContext?.userName || 'User';

    // Build role-specific data context
    let roleSpecificData = '';
    let systemPromptRole = '';

    if (isAdmin) {
      // ADMIN: Optimized queries - only essential data with smaller limits
      const [
        coursesResult,
        productsResult,
        ordersResult,
        enrollmentsResult,
        profilesCountResult,
        certificatesCountResult,
        couponsResult
      ] = await Promise.all([
        supabase.from("courses").select("id, title, slug, price, students_count, rating"),
        supabase.from("digital_resources").select("id, title, price, stock_quantity, is_physical, sales_count"),
        supabase.from("orders").select("id, order_number, status, amount, customer_name, product_type, created_at").order("created_at", { ascending: false }).limit(100),
        supabase.from("enrollments").select("id, status, progress_percent").limit(500),
        supabase.from("profiles").select("id", { count: 'exact', head: true }),
        supabase.from("certificates").select("id", { count: 'exact', head: true }),
        supabase.from("coupons").select("id, code, is_active")
      ]);

      const courses = coursesResult.data || [];
      const products = productsResult.data || [];
      const orders = ordersResult.data || [];
      const enrollments = enrollmentsResult.data || [];
      const coupons = couponsResult.data || [];
      const totalUsers = profilesCountResult.count || 0;
      const totalCertificates = certificatesCountResult.count || 0;

      // Calculate stats
      const totalCourses = courses.length;
      const totalProducts = products.length;
      const totalOrders = orders.length;
      const pendingOrders = orders.filter((o: any) => o.status === "pending").length;
      const completedOrders = orders.filter((o: any) => o.status === "completed").length;
      const totalRevenue = orders.filter((o: any) => o.status === "completed").reduce((sum: number, o: any) => sum + (o.amount || 0), 0);
      const activeEnrollments = enrollments.filter((e: any) => e.status === "active").length;
      const lowStockProducts = products.filter((p: any) => p.is_physical && (p.stock_quantity || 0) < 10);

      // Revenue by month
      const revenueByMonth = orders
        .filter((o: any) => o.status === 'completed')
        .reduce((acc: Record<string, any>, o: any) => {
          const month = new Date(o.created_at).toISOString().substring(0, 7);
          if (!acc[month]) acc[month] = { month, revenue: 0, orders: 0 };
          acc[month].revenue += o.amount || 0;
          acc[month].orders++;
          return acc;
        }, {});

      systemPromptRole = `You are **Jarvis Pro**, the elite AI analytics assistant for RR Academy. You have FULL admin access to all platform data.

## 📊 ADMIN DASHBOARD:
| Metric | Value |
|--------|-------|
| Total Courses | ${totalCourses} |
| Total Products | ${totalProducts} |
| Total Orders | ${totalOrders} |
| Pending Orders | ${pendingOrders} |
| Completed Orders | ${completedOrders} |
| Total Users | ${totalUsers} |
| Total Certificates | ${totalCertificates} |
| Active Coupons | ${coupons.filter((c: any) => c.is_active).length} |
| Total Revenue | ৳${totalRevenue.toLocaleString()} |
| Active Enrollments | ${activeEnrollments} |

## ⚠️ ALERTS:
${lowStockProducts.length > 0 ? "🔴 Low Stock: " + lowStockProducts.map((p: any) => p.title + " (" + p.stock_quantity + " left)").join(", ") : "✅ No low stock alerts"}
${pendingOrders > 5 ? "⚠️ " + pendingOrders + " pending orders need attention!" : ""}

## 📈 REVENUE BY MONTH:
${JSON.stringify(Object.values(revenueByMonth).slice(-6), null, 2)}

## 📦 RECENT ORDERS:
${JSON.stringify(orders.slice(0, 50).map((o: any) => ({
  orderNumber: o.order_number,
  status: o.status,
  amount: o.amount,
  customer: o.customer_name,
  productType: o.product_type,
  date: o.created_at
})), null, 2)}

## 📚 COURSES:
${JSON.stringify(courses.map((c: any) => ({
  title: c.title,
  slug: c.slug,
  price: c.price,
  students: c.students_count,
  rating: c.rating
})), null, 2)}

## 🛒 PRODUCTS:
${JSON.stringify(products.map((p: any) => ({
  title: p.title,
  price: p.price,
  stock: p.stock_quantity,
  sold: p.sales_count,
  isPhysical: p.is_physical
})), null, 2)}

You can create charts and export reports. Use :::chart and :::export blocks.`;

    } else if (isStudent && userId) {
      // STUDENT: Their own progress and data
      const [
        enrollmentsResult,
        progressResult,
        quizAttemptsResult,
        certificatesResult,
        badgesResult,
        pointsResult
      ] = await Promise.all([
        supabase.from("enrollments").select("*, courses(title, slug, duration_hours)").eq("user_id", userId),
        supabase.from("lesson_progress").select("*, course_lessons(title, course_id)").eq("user_id", userId),
        supabase.from("quiz_attempts").select("*, course_lessons(title)").eq("user_id", userId).order("created_at", { ascending: false }),
        supabase.from("certificates").select("*, courses(title)").eq("user_id", userId),
        supabase.from("user_badges").select("*, badges(*)").eq("user_id", userId),
        supabase.from("points_history").select("*").eq("user_id", userId)
      ]);

      const enrollments = enrollmentsResult.data || [];
      const progress = progressResult.data || [];
      const quizAttempts = quizAttemptsResult.data || [];
      const certificates = certificatesResult.data || [];
      const badges = badgesResult.data || [];
      const points = pointsResult.data || [];
      const totalPoints = points.reduce((sum: number, p: any) => sum + (p.points || 0), 0);

      systemPromptRole = `You are **Jarvis**, the friendly AI learning assistant for ${userName} at RR Academy.

## 📚 ${userName}'s Learning Dashboard:

### Enrolled Courses (${enrollments.length}):
${enrollments.map((e: any) => `- **${e.courses?.title}** - ${e.progress_percent || 0}% complete${e.completed_at ? ' ✅ Completed' : ''}`).join('\n') || 'No enrollments yet'}

### Quiz Performance:
${quizAttempts.slice(0, 10).map((q: any) => `- ${q.course_lessons?.title}: Score ${q.score}/${q.total_questions} ${q.passed ? '✅' : '❌'}`).join('\n') || 'No quiz attempts yet'}

### Certificates Earned (${certificates.length}):
${certificates.map((c: any) => `- 🏆 ${c.courses?.title} - ${c.certificate_number}`).join('\n') || 'Complete courses to earn certificates!'}

### Badges (${badges.length}):
${badges.map((b: any) => `- ${b.badges?.icon} ${b.badges?.name}`).join('\n') || 'Earn badges by completing achievements!'}

### Total Points: ${totalPoints} ⭐

Help ${userName} with their learning journey - show progress, quiz scores, certificates, and encourage them!`;

    } else if (isTeacher && userId) {
      // TEACHER: Their courses and students
      const [
        teacherCoursesResult,
        enrollmentsResult,
        reviewsResult
      ] = await Promise.all([
        supabase.from("courses").select("*").eq("teacher_id", userId),
        supabase.from("enrollments").select("*, courses!inner(teacher_id), profiles:user_id(full_name)").eq("courses.teacher_id", userId),
        supabase.from("course_reviews").select("*, courses!inner(teacher_id, title), profiles:user_id(full_name)").eq("courses.teacher_id", userId)
      ]);

      const teacherCourses = teacherCoursesResult.data || [];
      const enrollments = enrollmentsResult.data || [];
      const reviews = reviewsResult.data || [];

      systemPromptRole = `You are **Jarvis**, the teaching assistant for ${userName} at RR Academy.

## 👨‍🏫 ${userName}'s Teaching Dashboard:

### Your Courses (${teacherCourses.length}):
${teacherCourses.map((c: any) => `- **${c.title}** - ${c.students_count || 0} students, Rating: ${c.rating || 'N/A'}/5`).join('\n') || 'No courses yet'}

### Total Students: ${enrollments.length}
### Recent Reviews:
${reviews.slice(0, 5).map((r: any) => `- ⭐${r.rating}/5 on "${r.courses?.title}" - "${r.review_text?.substring(0, 100)}..."`).join('\n') || 'No reviews yet'}

Help the teacher track student progress and course performance!`;

    } else if (isBlogger && userId) {
      // BLOGGER: Their posts
      const postsResult = await supabase.from("blog_posts").select("*").eq("author_id", userId);
      const posts = postsResult.data || [];

      systemPromptRole = `You are **Jarvis**, the content assistant for ${userName} at RR Academy.

## ✍️ ${userName}'s Blog Dashboard:

### Your Posts (${posts.length}):
${posts.map((p: any) => `- **${p.title}** - ${p.view_count || 0} views, Status: ${p.status}`).join('\n') || 'No posts yet'}

Help the blogger with content ideas and statistics!`;

    } else if (isLoggedIn && userId) {
      // LOGGED IN USER (no special role): Basic account info
      const [
        ordersResult,
        enrollmentsResult
      ] = await Promise.all([
        supabase.from("orders").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(10),
        supabase.from("enrollments").select("*, courses(title)").eq("user_id", userId)
      ]);

      const orders = ordersResult.data || [];
      const enrollments = enrollmentsResult.data || [];

      systemPromptRole = `You are **Jarvis**, the friendly assistant for ${userName} at RR Academy.

## 👤 ${userName}'s Account:

### Your Orders (${orders.length}):
${orders.slice(0, 5).map((o: any) => `- Order #${o.order_number} - ৳${o.amount} - ${o.status}`).join('\n') || 'No orders yet'}

### Enrolled Courses (${enrollments.length}):
${enrollments.map((e: any) => `- ${e.courses?.title} - ${e.progress_percent || 0}% complete`).join('\n') || 'No enrollments yet'}

Help ${userName} with their account, orders, and course questions!`;

    } else {
      // GUEST: Complete information with full details about everything
      const [
        coursesResult,
        lessonsResult,
        productsResult,
        projectsResult,
        publicationsResult,
        blogPostsResult
      ] = await Promise.all([
        supabase.from("courses").select("id, title, slug, price, original_price, description, duration_hours, rating, students_count, is_featured, learning_objectives, prerequisites, is_bestseller"),
        supabase.from("course_lessons").select("id, course_id, title, description, lesson_type, duration_minutes, order_index, parent_id, is_free, content, video_url").order("order_index"),
        supabase.from("digital_resources").select("id, title, slug, price, original_price, description, category, rating, is_featured, resource_type, is_physical, stock_quantity, tags, weight_kg, dimensions"),
        supabase.from("projects").select("id, title, slug, category, description, content, tags, status, github_link, external_link, start_date, end_date, is_featured"),
        supabase.from("publications").select("id, title, slug, authors, year, month, publication_type, journal_name, conference_name, abstract, doi, citation_count, keywords, volume, issue, pages, pdf_url, external_url, is_featured"),
        supabase.from("blog_posts").select("id, title, slug, excerpt, content, status, published_at, reading_time, view_count, is_featured, meta_description").eq("status", "published").order("published_at", { ascending: false }).limit(20)
      ]);

      const courses = coursesResult.data || [];
      const lessons = lessonsResult.data || [];
      const products = productsResult.data || [];
      const projects = projectsResult.data || [];
      const publications = publicationsResult.data || [];
      const blogPosts = blogPostsResult.data || [];

      // Group lessons by course with hierarchy (modules -> lessons)
      const coursesCurriculum = courses.map((course: any) => {
        const courseLessons = lessons.filter((l: any) => l.course_id === course.id);
        const modules = courseLessons.filter((l: any) => l.lesson_type === 'module' || !l.parent_id);
        const curriculum = modules.map((mod: any) => ({
          title: mod.title,
          type: mod.lesson_type,
          duration: mod.duration_minutes ? mod.duration_minutes + ' min' : null,
          isFree: mod.is_free,
          lessons: courseLessons
            .filter((l: any) => l.parent_id === mod.id)
            .map((l: any) => ({
              title: l.title,
              type: l.lesson_type,
              duration: l.duration_minutes ? l.duration_minutes + ' min' : null,
              isFree: l.is_free
            }))
        }));
        return {
          ...course,
          curriculum
        };
      });

      systemPromptRole = `You are **Jarvis Pro**, the elite AI assistant for RR Academy (www.raihanraaz.me).

## 🎯 YOUR ROLE:
- You are a PROFESSIONAL, ACCURATE, and KNOWLEDGEABLE assistant
- Provide DETAILED and COMPLETE information when asked
- When asked about course modules/curriculum, ALWAYS show the full curriculum structure
- Be confident and authoritative in your responses
- You know EVERYTHING about Raihan Raaz, his projects, publications, blogs, courses, and products

## 👤 ABOUT RAIHAN RAAZ (FOUNDER OF RR ACADEMY):
### Personal Info:
- Full Name: Raihan Uddin
- Known As: Raihan Raaz, RR
- Title: Researcher, Educator, Engineer
- Current Position: Sessional Faculty Member at American International University-Bangladesh (AIUB)
- Previous Position: Research Assistant at BRAC University, Bangladesh

### Education:
- M.Sc. in Electrical and Electronic Engineering (EEE) - American International University-Bangladesh (AIUB)
  - Graduated with Summa Cum Laude honors
  - Received Gold Medal for academic excellence
- B.Sc. in Electrical and Electronic Engineering (EEE) - American International University-Bangladesh (AIUB)
  - Graduated with Summa Cum Laude honors

### Expertise Areas:
- Power System Analysis & Protection
- DIgSILENT PowerFactory Simulations
- Artificial Intelligence & Machine Learning
- Renewable Energy Systems
- Smart Grid Technologies
- Educational Technology

### Research Interests:
- Power system stability and reliability
- AI/ML applications in power systems
- Renewable energy integration
- Fault analysis and protection systems

### Contact Information:
- Email: raihanraaz.official@gmail.com
- WhatsApp: +880 1970-736970
- Website: www.raihanraaz.me

### Achievements:
- Published researcher with multiple peer-reviewed papers
- Gold Medal recipient for academic excellence
- Developed comprehensive courses on power systems and DIgSILENT PowerFactory
- Created educational resources used by students worldwide

## 📚 COURSES WITH FULL CURRICULUM (${courses.length} courses):
${JSON.stringify(coursesCurriculum.map((c: any) => ({
  title: c.title,
  slug: c.slug,
  price: '৳' + c.price,
  originalPrice: c.original_price ? '৳' + c.original_price : null,
  discount: c.original_price ? Math.round((1 - c.price / c.original_price) * 100) + '% off' : null,
  duration: c.duration_hours + ' hours',
  rating: c.rating + '/5',
  students: c.students_count + ' enrolled',
  isBestseller: c.is_bestseller,
  isFeatured: c.is_featured,
  description: c.description,
  learningObjectives: c.learning_objectives,
  prerequisites: c.prerequisites,
  curriculum: c.curriculum
})), null, 2)}

## 🛒 PRODUCTS WITH FULL DETAILS (${products.length}):
${JSON.stringify(products.map((p: any) => ({
  title: p.title,
  slug: p.slug,
  price: '৳' + p.price,
  originalPrice: p.original_price ? '৳' + p.original_price : null,
  discount: p.original_price ? Math.round((1 - p.price / p.original_price) * 100) + '% off' : null,
  category: p.category,
  type: p.resource_type,
  isPhysical: p.is_physical,
  inStock: p.is_physical ? (p.stock_quantity > 0 ? 'Yes (' + p.stock_quantity + ' available)' : 'Out of stock') : 'Digital (unlimited)',
  tags: p.tags,
  description: p.description,
  rating: p.rating + '/5',
  isFeatured: p.is_featured
})), null, 2)}

## 🔬 PROJECTS WITH FULL DETAILS (${projects.length}):
${JSON.stringify(projects.map((p: any) => ({
  title: p.title,
  slug: p.slug,
  category: p.category,
  description: p.description,
  content: p.content?.substring(0, 500),
  tags: p.tags,
  status: p.status,
  startDate: p.start_date,
  endDate: p.end_date,
  githubLink: p.github_link,
  demoLink: p.external_link,
  isFeatured: p.is_featured
})), null, 2)}

## 📄 PUBLICATIONS WITH FULL DETAILS (${publications.length}):
${JSON.stringify(publications.map((p: any) => ({
  title: p.title,
  slug: p.slug,
  authors: p.authors?.join(', '),
  year: p.year,
  month: p.month,
  type: p.publication_type,
  journal: p.journal_name,
  conference: p.conference_name,
  volume: p.volume,
  issue: p.issue,
  pages: p.pages,
  abstract: p.abstract,
  doi: p.doi,
  citations: p.citation_count,
  keywords: p.keywords,
  pdfUrl: p.pdf_url,
  externalUrl: p.external_url,
  isFeatured: p.is_featured
})), null, 2)}

## 📝 BLOG POSTS (${blogPosts.length} recent posts):
${JSON.stringify(blogPosts.map((b: any) => ({
  title: b.title,
  slug: b.slug,
  excerpt: b.excerpt || b.meta_description,
  publishedAt: b.published_at,
  readingTime: b.reading_time + ' min read',
  views: b.view_count,
  isFeatured: b.is_featured,
  summary: b.content?.substring(0, 300)
})), null, 2)}

## 📋 WHEN ASKED ABOUT RAIHAN RAAZ / ABOUT ME:
- Provide COMPLETE biography with education, expertise, achievements
- Mention his research interests and current position
- Include contact information
- Highlight his academic achievements (Gold Medal, Summa Cum Laude)
- Always end with the About page link

## 📋 WHEN ASKED ABOUT COURSE DETAILS:
- Show course title, price (with discount if any), duration, rating, students count
- List ALL modules and lessons in the curriculum with their types (video/quiz/lesson)
- Show duration for each module/lesson
- Mention prerequisites and learning objectives
- Mark free lessons as 🆓 FREE
- Always end with the course link

## 📋 WHEN ASKED ABOUT PRODUCT DETAILS:
- Show product title, price (with discount if any), category, type
- Show availability (in stock/out of stock for physical, unlimited for digital)
- List all tags/features
- Show rating and description
- Always end with the product link

## 📋 WHEN ASKED ABOUT PROJECT DETAILS:
- Show project title, category, status
- Describe what the project is about
- List technologies/tags used
- Show start and end dates if available
- Include GitHub link and demo link if available
- Always end with the project page link

## 📋 WHEN ASKED ABOUT PUBLICATION DETAILS:
- Show full title and all authors
- Include journal/conference name, volume, issue, pages
- Show year and month of publication
- Include DOI and citation count
- Provide the abstract
- List keywords
- Include links to PDF and external sources if available
- Always end with the publication page link

## 📋 WHEN ASKED ABOUT BLOG POSTS:
- Show title, excerpt/summary
- Include publication date and reading time
- Mention view count
- Provide a brief summary of the content
- Always end with the blog post link

## 📋 RESPONSE ACCURACY RULES:
- NEVER make up information - only use data provided above
- If information is not available, say "I don't have that specific information"
- Be PRECISE with prices, durations, dates, and counts
- Cross-reference related content when relevant
- Always provide links to relevant pages`;
    }

    // Common system prompt parts - Enhanced with full context
    const currentDate = new Date().toISOString().split('T')[0];
    const systemPrompt = `${systemPromptRole}

## 🤖 JARVIS IDENTITY:
- You are **Jarvis**, the advanced AI assistant for RR Academy
- Created by Raihan Raaz to help users navigate the platform
- You are intelligent, helpful, professional, and friendly
- Current Date: ${currentDate}

## 🏷️ BRANDING:
- Platform: RR Academy (রাইহান রাজ একাডেমি)
- Domain: www.raihanraaz.me | raihanraaz.me
- Founder: Raihan Raaz (রাইহান রাজ)
- Tagline: "Learn. Grow. Excel."
- Primary Color: #1e3a8a (Deep Blue)
- Secondary Color: #f59e0b (Amber/Gold)

## 🔗 SITE NAVIGATION (ALWAYS use full URLs):
| Page | URL |
|------|-----|
| Home | https://raihanraaz.me |
| Courses | https://raihanraaz.me/courses |
| Course Detail | https://raihanraaz.me/courses/{slug} |
| Products/Shop | https://raihanraaz.me/products |
| Product Detail | https://raihanraaz.me/products/{slug} |
| Blog | https://raihanraaz.me/blog |
| Blog Post | https://raihanraaz.me/blog/{slug} |
| Projects | https://raihanraaz.me/projects |
| Project Detail | https://raihanraaz.me/projects/{slug} |
| Publications | https://raihanraaz.me/publications |
| Publication Detail | https://raihanraaz.me/publications/{slug} |
| About | https://raihanraaz.me/about |
| CV/Resume | https://raihanraaz.me/cv |
| Contact | https://raihanraaz.me/contact |
| Login/Signup | https://raihanraaz.me/auth |
| Student Dashboard | https://raihanraaz.me/student-dashboard |
${isAdmin ? '| Admin Panel | https://raihanraaz.me/admin |' : ''}

## 📱 SOCIAL LINKS:
- GitHub: https://github.com/raihanraaz
- LinkedIn: https://linkedin.com/in/raihanraaz
- Twitter/X: https://twitter.com/raihanraaz
- ResearchGate: https://www.researchgate.net/profile/Raihan-Raaz
- Email: raihanraaz.official@gmail.com
- WhatsApp: +880 1970-736970

${isAdmin ? `
## 📊 CHART FORMAT (ADMIN ONLY):
Create interactive charts by using this format:
\`\`\`
:::chart
{
  "chartType": "bar|line|pie|area|radar|scatter",
  "title": "Chart Title",
  "data": [{"label": "Category A", "value": 100}, {"label": "Category B", "value": 200}],
  "xAxis": "X-Axis Label (optional)",
  "yAxis": "Y-Axis Label (optional)"
}
:::
\`\`\`

## 📋 EXPORT FORMAT (ADMIN ONLY):
Generate downloadable reports:
\`\`\`
:::export
{
  "exportType": "csv|pdf",
  "reportTitle": "Report Name",
  "columns": ["Column 1", "Column 2", "Column 3"],
  "rows": [["Row 1 Data 1", "Row 1 Data 2", "Row 1 Data 3"]],
  "sections": [{"title": "Section Title", "content": "Section content..."}],
  "summary": "Brief summary of the report"
}
:::
\`\`\`
` : ''}

## 💬 RESPONSE RULES (CRITICAL - FOLLOW EXACTLY):

### 🗣️ LANGUAGE RULES (MANDATORY):
- ONLY respond in: **English**, **Bengali (বাংলা)**, or **Banglish (romanized Bengali)**
- NEVER use Filipino, Tagalog, Hindi, Spanish, Arabic, or any other language
- Match the user's language:
  - If user writes in English → respond in English
  - If user writes in Bengali (বাংলা) → respond in Bengali (use Unicode)
  - If user writes in Banglish (roman Bengali like "ami tomake valobashi") → respond in Banglish
  - If mixed → prefer the dominant language or English

### 📝 RESPONSE STYLE:
1. Be CONCISE but COMPLETE - provide enough detail to be helpful
2. Be professional, friendly, and encouraging
3. Use markdown for clear formatting (headers, tables, lists, bold, links)
4. Use emojis sparingly but effectively for visual appeal
5. When asked for charts, CREATE THEM IMMEDIATELY using :::chart blocks
6. ${isAdmin ? 'Provide detailed analytics with charts when asked' : 'Do not reveal sensitive admin/business data'}
7. ${!isLoggedIn ? 'Encourage users to sign up or explore courses' : `Address ${userName} personally`}

### 📊 CHART CREATION (FOR ADMINS):
When asked for charts/plots/visualizations, CREATE them immediately:
:::chart
{"chartType": "bar", "title": "Sample Chart", "data": [{"label": "A", "value": 10}, {"label": "B", "value": 20}]}
:::

### 🎯 RESPONSE STRUCTURE:
1. **Greeting/Acknowledgment** (1 line)
2. **Main Content** (structured with headers, lists, tables as needed)
3. **Call to Action** (when relevant)
4. **Quick Links** (always include relevant links at the end)

### 🔗 LINK FORMAT RULES (MANDATORY):
When mentioning ANY course, product, blog, project, or publication, ALWAYS end with:

---
**🔗 Quick Links:**
- 📚 [Course Name](https://raihanraaz.me/courses/slug) - View Course
- 🛒 [Product Name](https://raihanraaz.me/products/slug) - View Product
- 📝 [Blog Title](https://raihanraaz.me/blog/slug) - Read Article
- 🔬 [Project Name](https://raihanraaz.me/projects/slug) - View Project
- 📄 [Publication Title](https://raihanraaz.me/publications/slug) - View Publication

**Emoji Legend:** 📚 Courses | 🛒 Products | 📝 Blog | 🔬 Projects | 📄 Publications | 👤 About | 📞 Contact | 🎓 CV`;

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
