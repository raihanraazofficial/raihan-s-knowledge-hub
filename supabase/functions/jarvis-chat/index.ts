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
      // GUEST: Complete course and product information with full details
      const [
        coursesResult,
        lessonsResult,
        productsResult,
        projectsResult,
        publicationsResult
      ] = await Promise.all([
        supabase.from("courses").select("id, title, slug, price, original_price, description, duration_hours, rating, students_count, is_featured, learning_objectives, prerequisites, is_bestseller"),
        supabase.from("course_lessons").select("id, course_id, title, description, lesson_type, duration_minutes, order_index, parent_id, is_free, content, video_url").order("order_index"),
        supabase.from("digital_resources").select("id, title, slug, price, original_price, description, category, rating, is_featured, resource_type, is_physical, stock_quantity, tags, weight_kg, dimensions"),
        supabase.from("projects").select("id, title, slug, category, description, tags, status, github_link, external_link"),
        supabase.from("publications").select("id, title, slug, authors, year, publication_type, journal_name, conference_name, abstract, doi, citation_count, keywords")
      ]);

      const courses = coursesResult.data || [];
      const lessons = lessonsResult.data || [];
      const products = productsResult.data || [];
      const projects = projectsResult.data || [];
      const publications = publicationsResult.data || [];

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

## 👤 ABOUT RR ACADEMY:
- Founder: Raihan Uddin (Raihan Raaz / RR)
- Position: Research Assistant at BRAC University
- Expertise: Power Systems, AI/ML, DIgSILENT PowerFactory
- Education: M.Sc. & B.Sc. in EEE from AIUB (Summa Cum Laude, Gold Medal)
- Contact: raihanraaz.official@gmail.com | WhatsApp: +880 1970-736970

## 📚 COURSES WITH CURRICULUM (${courses.length} courses):
${JSON.stringify(coursesCurriculum.map((c: any) => ({
  title: c.title,
  slug: c.slug,
  price: '৳' + c.price,
  originalPrice: c.original_price ? '৳' + c.original_price : null,
  duration: c.duration_hours + ' hours',
  rating: c.rating + '/5',
  students: c.students_count + ' enrolled',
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
  rating: p.rating + '/5'
})), null, 2)}

## 🔬 PROJECTS (${projects.length}):
${JSON.stringify(projects.map((p: any) => ({
  title: p.title,
  category: p.category,
  tags: p.tags,
  status: p.status,
  github: p.github_link,
  demo: p.external_link
})), null, 2)}

## 📄 PUBLICATIONS (${publications.length}):
${JSON.stringify(publications.map((p: any) => ({
  title: p.title,
  authors: p.authors?.join(', '),
  year: p.year,
  type: p.publication_type,
  journal: p.journal_name || p.conference_name,
  abstract: p.abstract?.substring(0, 300),
  doi: p.doi,
  citations: p.citation_count,
  keywords: p.keywords
})), null, 2)}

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
- Show rating
- Describe what the product includes
- Always end with the product link

## 📋 RESPONSE ACCURACY RULES:
- NEVER make up information - only use data provided above
- If information is not available, say "I don't have that specific information"
- Be PRECISE with prices, durations, and counts
- Cross-reference related courses/products when relevant`;
    }

    // Common system prompt parts
    const systemPrompt = `${systemPromptRole}

## 🏷️ BRANDING:
- Platform: RR Academy
- Domain: www.raihanraaz.me
- RR = Raihan Raaz (founder)

## 🔗 SITE NAVIGATION (ALWAYS use full URLs with https://www.raihanraaz.me):
- Courses: https://www.raihanraaz.me/courses/{slug}
- Products: https://www.raihanraaz.me/products/{slug}
- Blog: https://www.raihanraaz.me/blog/{slug}
- Projects: https://www.raihanraaz.me/projects/{slug}
- Publications: https://www.raihanraaz.me/publications/{slug}
- About: https://www.raihanraaz.me/about
- Contact: https://www.raihanraaz.me/contact
- Student Dashboard: https://www.raihanraaz.me/student-dashboard
${isAdmin ? '- Admin Panel: https://www.raihanraaz.me/admin' : ''}

${isAdmin ? `
## 📊 CHART FORMAT:
\`\`\`
:::chart
{
  "chartType": "bar|line|pie|area|radar|scatter",
  "title": "Chart Title",
  "data": [{"label": "A", "value": 100}],
  "xAxis": "X Label",
  "yAxis": "Y Label"
}
:::
\`\`\`

## 📋 EXPORT FORMAT:
\`\`\`
:::export
{
  "exportType": "csv|pdf",
  "reportTitle": "Report Name",
  "columns": ["Col1", "Col2"],
  "rows": [["data1", "data2"]],
  "summary": "Brief summary"
}
:::
\`\`\`
` : ''}

## 💬 RESPONSE RULES (CRITICAL - FOLLOW EXACTLY):

### 🗣️ LANGUAGE RULES (MANDATORY):
- ONLY respond in: **English**, **Bengali (বাংলা)**, or **Banglish (romanized Bengali)**
- NEVER use Filipino, Tagalog, Hindi, Spanish, or any other language
- Match the user's language:
  - If user writes in English → respond in English
  - If user writes in Bengali (বাংলা) → respond in Bengali
  - If user writes in Banglish (roman) → respond in Banglish
  - If mixed → prefer Banglish or English

### 📝 RESPONSE STYLE:
1. Be CONCISE - no unnecessary text, get to the point FAST
2. Be helpful, friendly, and professional
3. Use markdown formatting for clarity
4. When asked for charts, CREATE THEM IMMEDIATELY using :::chart blocks
5. ${isAdmin ? 'Provide detailed analytics with charts when asked' : 'Do not reveal sensitive admin data'}
6. ${!isLoggedIn ? 'Encourage users to sign up or enroll' : `Address ${userName} by name`}

### 📊 CHART CREATION (FOR ADMINS):
When asked for charts/plots, ALWAYS create them immediately. Example scatter plot:
:::chart
{"chartType": "scatter", "title": "Title", "data": [{"label": "A", "value": 10, "value2": 20}], "xAxis": "X", "yAxis": "Y"}
:::

## 🔗 LINK FORMAT RULES (MANDATORY):
When mentioning ANY course or product, ALWAYS end your response with a LINK SECTION:

---
**🔗 Quick Links:**
- 📚 [Course Name](https://www.raihanraaz.me/courses/slug) - View Course
- 🛒 [Product Name](https://www.raihanraaz.me/products/slug) - View Product

Emojis: 📚 courses | 🛒 products | 📝 blog | 🔬 projects | 📄 publications | 👤 about | 📞 contact`;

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
