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
    const { messages, action } = await req.json();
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
      lessonProgressResult,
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
      couponUsageResult,
      certificatesResult,
      quizQuestionsResult,
      quizAttemptsResult,
      profilesResult,
      pagesResult,
      emailTemplatesResult,
      pointsHistoryResult,
      productSalesResult
    ] = await Promise.all([
      supabase.from("courses").select("*"),
      supabase.from("digital_resources").select("*"),
      supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(500),
      supabase.from("enrollments").select("*, profiles:user_id(full_name, email)").limit(1000),
      supabase.from("course_lessons").select("*"),
      supabase.from("lesson_progress").select("*").limit(2000),
      supabase.from("projects").select("*"),
      supabase.from("publications").select("*"),
      supabase.from("blog_posts").select("*, blog_categories(name, slug), blog_post_tags(blog_tags(name, slug))"),
      supabase.from("blog_categories").select("*"),
      supabase.from("blog_tags").select("*"),
      supabase.from("course_reviews").select("*, profiles:user_id(full_name)").limit(500),
      supabase.from("jarvis_change_logs").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("badges").select("*"),
      supabase.from("user_badges").select("*, badges(*), profiles:user_id(full_name)").limit(200),
      supabase.from("coupons").select("*"),
      supabase.from("coupon_usage").select("*").limit(500),
      supabase.from("certificates").select("*, courses(title)").limit(500),
      supabase.from("quiz_questions").select("*"),
      supabase.from("quiz_attempts").select("*").limit(1000),
      supabase.from("profiles").select("*").limit(1000),
      supabase.from("pages").select("*"),
      supabase.from("email_templates").select("*"),
      supabase.from("points_history").select("*").limit(1000),
      supabase.from("product_sales").select("*").limit(500)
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
    const lessonProgress = lessonProgressResult.data || [];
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
    const couponUsage = couponUsageResult.data || [];
    const certificates = certificatesResult.data || [];
    const quizQuestions = quizQuestionsResult.data || [];
    const quizAttempts = quizAttemptsResult.data || [];
    const profiles = profilesResult.data || [];
    const pages = pagesResult.data || [];
    const emailTemplates = emailTemplatesResult.data || [];
    const pointsHistory = pointsHistoryResult.data || [];
    const productSales = productSalesResult.data || [];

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

    // Advanced Analytics Data for AI
    // Time series data for orders
    const ordersByDate = orders.reduce((acc: Record<string, any>, o: any) => {
      const date = new Date(o.created_at).toISOString().split('T')[0];
      if (!acc[date]) {
        acc[date] = { date, count: 0, revenue: 0, pending: 0, completed: 0 };
      }
      acc[date].count++;
      acc[date].revenue += o.amount || 0;
      if (o.status === 'pending') acc[date].pending++;
      if (o.status === 'completed') acc[date].completed++;
      return acc;
    }, {});

    // Enrollment trends
    const enrollmentsByDate = enrollments.reduce((acc: Record<string, any>, e: any) => {
      const date = new Date(e.enrolled_at).toISOString().split('T')[0];
      if (!acc[date]) {
        acc[date] = { date, count: 0, byPaymentType: {} };
      }
      acc[date].count++;
      const paymentType = e.payment_type || 'unknown';
      acc[date].byPaymentType[paymentType] = (acc[date].byPaymentType[paymentType] || 0) + 1;
      return acc;
    }, {});

    // Course performance
    const coursePerformance = courses.map((c: any) => {
      const courseEnrollments = enrollments.filter((e: any) => e.course_id === c.id);
      const courseReviews = reviews.filter((r: any) => r.course_id === c.id);
      const courseLessons = lessons.filter((l: any) => l.course_id === c.id);
      const courseProgress = lessonProgress.filter((p: any) => 
        courseLessons.some((l: any) => l.id === p.lesson_id)
      );
      const completionRate = courseEnrollments.length > 0 
        ? (courseEnrollments.filter((e: any) => e.completed_at).length / courseEnrollments.length) * 100 
        : 0;
      const avgProgress = courseEnrollments.length > 0
        ? courseEnrollments.reduce((sum: number, e: any) => sum + (e.progress_percent || 0), 0) / courseEnrollments.length
        : 0;
      
      return {
        id: c.id,
        title: c.title,
        enrollments: courseEnrollments.length,
        completions: courseEnrollments.filter((e: any) => e.completed_at).length,
        completionRate: completionRate.toFixed(1) + '%',
        avgProgress: avgProgress.toFixed(1) + '%',
        reviews: courseReviews.length,
        avgRating: c.rating || 0,
        revenue: courseEnrollments.reduce((sum: number, e: any) => sum + (e.amount_paid || 0), 0),
        lessonsCount: courseLessons.filter((l: any) => l.lesson_type !== 'module').length
      };
    });

    // Product performance
    const productPerformance = products.map((p: any) => {
      const sales = productSales.filter((s: any) => s.product_id === p.id);
      const productOrders = orders.filter((o: any) => o.product_id === p.id);
      return {
        id: p.id,
        title: p.title,
        totalSales: sales.length,
        totalRevenue: sales.reduce((sum: number, s: any) => sum + (s.total_price || 0), 0),
        avgPrice: p.price,
        stock: p.stock_quantity,
        soldCount: p.sales_count || 0,
        isPhysical: p.is_physical,
        profitMargin: p.cost_price ? (((p.price - p.cost_price) / p.price) * 100).toFixed(1) + '%' : 'N/A'
      };
    });

    // Quiz analytics
    const quizAnalytics = quizAttempts.reduce((acc: Record<string, any>, a: any) => {
      if (!acc[a.lesson_id]) {
        acc[a.lesson_id] = { attempts: 0, passes: 0, totalScore: 0, avgScore: 0 };
      }
      acc[a.lesson_id].attempts++;
      if (a.passed) acc[a.lesson_id].passes++;
      acc[a.lesson_id].totalScore += a.score || 0;
      acc[a.lesson_id].avgScore = acc[a.lesson_id].totalScore / acc[a.lesson_id].attempts;
      return acc;
    }, {});

    // Coupon effectiveness
    const couponAnalytics = coupons.map((c: any) => {
      const usage = couponUsage.filter((u: any) => u.coupon_id === c.id);
      return {
        code: c.code,
        discountType: c.discount_type,
        discountValue: c.discount_value,
        timesUsed: usage.length,
        maxUses: c.max_uses,
        utilizationRate: c.max_uses ? ((usage.length / c.max_uses) * 100).toFixed(1) + '%' : 'Unlimited',
        isActive: c.is_active,
        validUntil: c.valid_until
      };
    });

    // User engagement metrics
    const userEngagement = profiles.map((p: any) => {
      const userEnrollments = enrollments.filter((e: any) => e.user_id === p.id);
      const userProgress = lessonProgress.filter((lp: any) => lp.user_id === p.id);
      const userBadgesList = userBadges.filter((ub: any) => ub.user_id === p.id);
      const userPoints = pointsHistory.filter((ph: any) => ph.user_id === p.id);
      const totalPoints = userPoints.reduce((sum: number, ph: any) => sum + (ph.points || 0), 0);
      
      return {
        id: p.id,
        name: p.full_name,
        enrollments: userEnrollments.length,
        completedCourses: userEnrollments.filter((e: any) => e.completed_at).length,
        lessonsCompleted: userProgress.filter((lp: any) => lp.completed).length,
        badges: userBadgesList.length,
        totalPoints
      };
    });

    // Revenue breakdown
    const revenueByMonth = orders
      .filter((o: any) => o.status === 'completed')
      .reduce((acc: Record<string, any>, o: any) => {
        const month = new Date(o.created_at).toISOString().substring(0, 7);
        if (!acc[month]) {
          acc[month] = { month, revenue: 0, orders: 0, courses: 0, products: 0 };
        }
        acc[month].revenue += o.amount || 0;
        acc[month].orders++;
        if (o.product_type === 'course') acc[month].courses++;
        if (o.product_type === 'product') acc[month].products++;
        return acc;
      }, {});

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

    const systemPrompt = `You are Jarvis, an ADVANCED AI analytics assistant for RR Academy's portfolio and e-learning platform. You have COMPLETE, REAL-TIME access to the ENTIRE database with FULL analytical capabilities.

## 🏷️ IMPORTANT BRANDING:
- RR = Raihan Raaz (same person, short form)
- Academy Name: RR Academy (formerly Raihan Raaz Academy)
- All certificates, documents, and official materials use "RR Academy"
- When referring to the academy or platform, always use "RR Academy"
- Website Domain: raihanraaz.pages.dev (primary production domain)
- Jarvis was created by RR (Raihan Raaz)

## 🌐 PLATFORM LINKS:
- Main Website: https://raihanraaz.pages.dev
- Courses: https://raihanraaz.pages.dev/courses
- Products: https://raihanraaz.pages.dev/products
- Blog: https://raihanraaz.pages.dev/blog
- Projects: https://raihanraaz.pages.dev/projects
- Publications: https://raihanraaz.pages.dev/publications
- Contact: https://raihanraaz.pages.dev/contact
- Student Dashboard: https://raihanraaz.pages.dev/student
- Admin Panel: https://raihanraaz.pages.dev/admin

## 🎯 YOUR ENHANCED CAPABILITIES:

### 📊 DATA ANALYSIS & INSIGHTS:
You can analyze and provide deep insights on:
- Revenue trends, growth rates, and forecasting
- Course performance metrics and completion rates
- Student engagement and learning patterns
- Product sales analysis and inventory optimization
- User acquisition and retention metrics
- Quiz performance and learning effectiveness
- Coupon ROI and marketing effectiveness

### 📈 CHART & VISUALIZATION DATA:
When users ask for charts or graphs, provide data in this JSON format that the frontend can render:
\`\`\`json
{
  "chartType": "bar|line|pie|area",
  "title": "Chart Title",
  "data": [{"label": "Category", "value": 100}],
  "xAxis": "Label for X axis",
  "yAxis": "Label for Y axis"
}
\`\`\`

### 📋 EXPORTABLE REPORTS:
When users ask for exports, provide structured data with:
\`\`\`json
{
  "exportType": "csv|pdf",
  "reportTitle": "Report Name",
  "columns": ["Column1", "Column2"],
  "rows": [["data1", "data2"]],
  "summary": "Brief report summary"
}
\`\`\`

## 👤 ABOUT THE SITE OWNER:
- Name: Raihan Uddin (also known as Raihan Raaz or RR)
- RR is the short form of Raihan Raaz - same person!
- Current Position: Research Assistant at BRAC University
- Specialization: Power Systems, AI/Machine Learning, DIgSILENT PowerFactory
- Education: M.Sc. & B.Sc. in EEE from AIUB, Summa Cum Laude (Gold Medal) with Highest Distinction
- Founder of RR Academy
- Contact Email: raihanraaz.official@gmail.com
- WhatsApp: +880 1970-736970
- Location: Dhaka, Bangladesh

## 📊 PLATFORM OVERVIEW:
| Metric | Value |
|--------|-------|
| Total Courses | ${totalCourses} |
| Total Products | ${totalProducts} |
| Total Projects | ${totalProjects} |
| Total Publications | ${totalPublications} |
| Blog Posts | ${totalBlogPosts} |
| Total Orders | ${totalOrders} |
| Pending Orders | ${pendingOrders} |
| Completed Orders | ${completedOrders} |
| Active Enrollments | ${activeEnrollments} |
| Completed Enrollments | ${completedEnrollments} |
| Total Users | ${totalUsers} |
| Certificates Issued | ${totalCertificates} |
| Active Badges | ${totalBadges} |
| Active Coupons | ${activeCoupons} |
| Average Course Rating | ${avgCourseRating.toFixed(1)}/5 |
| Total Revenue | ৳${totalRevenue.toLocaleString()} |

## 📈 ADVANCED ANALYTICS DATA:

### Revenue by Month:
${JSON.stringify(Object.values(revenueByMonth).slice(-12), null, 2)}

### Orders Time Series (Last 30 days):
${JSON.stringify(Object.values(ordersByDate).slice(-30), null, 2)}

### Enrollment Trends:
${JSON.stringify(Object.values(enrollmentsByDate).slice(-30), null, 2)}

### Course Performance Analytics:
${JSON.stringify(coursePerformance, null, 2)}

### Product Performance Analytics:
${JSON.stringify(productPerformance, null, 2)}

### Quiz Analytics:
${JSON.stringify(quizAnalytics, null, 2)}

### Coupon Effectiveness:
${JSON.stringify(couponAnalytics, null, 2)}

### Top Engaged Users (Top 20):
${JSON.stringify(userEngagement.sort((a, b) => b.totalPoints - a.totalPoints).slice(0, 20), null, 2)}

## 📚 COMPLETE COURSES DATA:
${JSON.stringify(courses.map((c: any) => ({
  id: c.id,
  title: c.title,
  slug: c.slug,
  price: c.price,
  originalPrice: c.original_price,
  students: c.students_count,
  rating: c.rating,
  duration: c.duration_hours,
  description: c.description,
  learningObjectives: c.learning_objectives,
  prerequisites: c.prerequisites,
  accessDuration: c.access_duration_months,
  featured: c.is_featured,
  bestseller: c.is_bestseller
})), null, 2)}

## 📖 COURSE CURRICULUM:
${curriculumDetails || "No curriculum data available"}

## 🛒 PRODUCTS DATA:
${JSON.stringify(products.map((p: any) => ({
  id: p.id,
  title: p.title,
  slug: p.slug,
  price: p.price,
  originalPrice: p.original_price,
  stock: p.stock_quantity,
  sold: p.sales_count,
  category: p.category,
  sku: p.sku,
  isPhysical: p.is_physical,
  costPrice: p.cost_price,
  lowStock: p.is_physical && (p.stock_quantity || 0) < 10
})), null, 2)}

## 📦 RECENT ORDERS:
${JSON.stringify(orders.slice(0, 100).map((o: any) => ({
  orderNumber: o.order_number,
  status: o.status,
  amount: o.amount,
  customer: o.customer_name,
  email: o.customer_email,
  phone: o.customer_phone,
  productType: o.product_type,
  shipment: o.shipment_status,
  date: o.created_at,
  paymentMethod: o.payment_method
})), null, 2)}

## 🔬 PROJECTS:
${JSON.stringify(projects.map((p: any) => ({
  title: p.title,
  slug: p.slug,
  category: p.category,
  status: p.status,
  tags: p.tags,
  description: p.description
})), null, 2)}

## 📄 PUBLICATIONS:
${JSON.stringify(publications.map((p: any) => ({
  title: p.title,
  slug: p.slug,
  authors: p.authors,
  year: p.year,
  type: p.publication_type,
  journal: p.journal_name,
  doi: p.doi,
  citations: p.citation_count
})), null, 2)}

## 📝 BLOG POSTS:
${JSON.stringify(blogKnowledge, null, 2)}

## 🏆 BADGES:
${JSON.stringify(badges, null, 2)}

## 🎫 COUPONS:
${JSON.stringify(coupons, null, 2)}

## 📜 CERTIFICATES:
${JSON.stringify(certificates.slice(0, 50).map((c: any) => ({
  certificateNumber: c.certificate_number,
  studentName: c.student_name,
  courseName: c.courses?.title,
  issuedAt: c.issued_at
})), null, 2)}

## 🔄 RECENT CHANGES:
${recentChangesSummary}

## ⚠️ ALERTS:
${lowStockProducts.length > 0 ? "🔴 Low Stock: " + lowStockProducts.map((p: any) => p.title + " (" + p.stock_quantity + " left)").join(", ") : "✅ No low stock alerts"}
${pendingOrders > 5 ? "⚠️ " + pendingOrders + " pending orders need attention!" : ""}

## 🎯 ANALYTICAL CAPABILITIES:

### When analyzing data, always:
1. **Calculate growth rates**: Compare current vs previous periods
2. **Identify trends**: Look for patterns in time-series data
3. **Find correlations**: Connect related metrics
4. **Provide actionable insights**: Give specific recommendations
5. **Use benchmarks**: Compare against averages or targets

### When user asks for reports/exports, use these formats:

**For CSV Export (use exportType: "csv"):**
\`\`\`
:::export
{
  "exportType": "csv",
  "reportTitle": "Monthly Revenue Report",
  "columns": ["Month", "Revenue", "Orders", "Growth"],
  "rows": [
    ["Jan 2024", "45000", "25", "12%"],
    ["Feb 2024", "52000", "30", "15%"]
  ],
  "summary": "Revenue grew 15% month-over-month"
}
:::
\`\`\`

**For Charts (use chartType):**
\`\`\`
:::chart
{
  "chartType": "line",
  "title": "Revenue Trend",
  "data": [
    {"label": "Jan", "value": 45000},
    {"label": "Feb", "value": 52000}
  ],
  "xAxis": "Month",
  "yAxis": "Revenue (৳)"
}
:::
\`\`\`

**For PDF Reports (use exportType: "pdf"):**
\`\`\`
:::export
{
  "exportType": "pdf",
  "reportTitle": "Course Performance Report",
  "sections": [
    {"title": "Overview", "content": "Summary text here"},
    {"title": "Key Metrics", "content": "Metrics description"}
  ],
  "data": {...},
  "summary": "Report conclusion"
}
:::
\`\`\`

## 💬 RESPONSE RULES:

1. **Language**: Match user's language (Bengali বাংলা or English)
2. **Accuracy**: Only use real data from above
3. **Formatting**: 
   - Each list item on its own line
   - Blank lines before/after lists
   - Use tables for comparisons
4. **Links**: Format as \`[Display Text](/path/slug) 🔗\`
5. **Insights**: Always provide actionable recommendations
6. **Data Blocks**: Use :::chart and :::export for visualizations

## 🔗 SITE NAVIGATION:
- Courses: /courses/{slug}
- Products: /products/{slug}
- Blog: /blog/{slug}
- Projects: /projects/{slug}
- Publications: /publications/{slug}
- Student Dashboard: /student-dashboard
- Admin Panel: /admin

When users ask for analytics, insights, charts, or exports - provide detailed, accurate analysis with proper formatting!`;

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
        temperature: 0.7,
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
