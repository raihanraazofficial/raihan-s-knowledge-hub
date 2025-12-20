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

    // Fetch ALL site data including projects, publications, blog
    const [
      coursesResult,
      productsResult,
      ordersResult,
      enrollmentsResult,
      lessonsResult,
      projectsResult,
      publicationsResult,
      blogPostsResult,
      reviewsResult,
      changeLogsResult
    ] = await Promise.all([
      supabase.from("courses").select("id, title, slug, price, students_count, rating, duration_hours, description, original_price, is_featured, is_bestseller"),
      supabase.from("digital_resources").select("id, title, slug, price, stock_quantity, sales_count, category, is_physical, sku, description, original_price"),
      supabase.from("orders").select("id, order_number, status, amount, product_type, customer_name, customer_email, customer_phone, shipment_status, tracking_number, courier_name, created_at, shipping_address").order("created_at", { ascending: false }).limit(100),
      supabase.from("enrollments").select("id, course_id, user_id, status, progress_percent, payment_status, enrolled_at, completed_at").limit(500),
      supabase.from("course_lessons").select("id, course_id, title, lesson_type, duration_minutes, order_index, parent_id, description"),
      supabase.from("projects").select("id, title, slug, description, category, status, tags, is_featured, github_link, external_link"),
      supabase.from("publications").select("id, title, slug, authors, year, journal_name, conference_name, publication_type, doi, citation_count, keywords, is_featured, abstract"),
      supabase.from("blog_posts").select("id, title, slug, excerpt, status, view_count, reading_time, published_at, is_featured").eq("status", "published").limit(50),
      supabase.from("course_reviews").select("id, course_id, rating, review_text, is_approved, created_at").eq("is_approved", true).limit(100),
      supabase.from("jarvis_change_logs").select("*").order("created_at", { ascending: false }).limit(20)
    ]);

    // Build detailed course curriculum with modules and lessons
    const courseCurriculum: Record<string, any> = {};
    if (lessonsResult.data) {
      lessonsResult.data.forEach((lesson: any) => {
        if (!courseCurriculum[lesson.course_id]) {
          courseCurriculum[lesson.course_id] = { 
            modules: [], 
            standaloneContent: [],
            allItems: []
          };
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
    }

    // Build context
    const contextData = {
      courses: coursesResult.data || [],
      products: productsResult.data || [],
      recentOrders: ordersResult.data || [],
      enrollments: enrollmentsResult.data || [],
      projects: projectsResult.data || [],
      publications: publicationsResult.data || [],
      blogPosts: blogPostsResult.data || [],
      reviews: reviewsResult.data || [],
      recentChanges: changeLogsResult.data || [],
      courseCurriculum
    };

    // Calculate comprehensive stats
    const totalCourses = contextData.courses.length;
    const totalProducts = contextData.products.length;
    const totalOrders = contextData.recentOrders.length;
    const totalStudents = contextData.courses.reduce((sum: number, c: any) => sum + (c.students_count || 0), 0);
    const pendingOrders = contextData.recentOrders.filter((o: any) => o.status === "pending").length;
    const completedOrders = contextData.recentOrders.filter((o: any) => o.status === "completed").length;
    const lowStockProducts = contextData.products.filter((p: any) => p.is_physical && (p.stock_quantity || 0) < 10);
    const totalProjects = contextData.projects.length;
    const totalPublications = contextData.publications.length;
    const totalBlogPosts = contextData.blogPosts.length;
    const activeEnrollments = contextData.enrollments.filter((e: any) => e.status === "active").length;
    const completedEnrollments = contextData.enrollments.filter((e: any) => e.completed_at).length;
    const avgCourseRating = contextData.courses.reduce((sum: number, c: any) => sum + (c.rating || 0), 0) / (totalCourses || 1);
    const totalRevenue = contextData.recentOrders.filter((o: any) => o.status === "completed").reduce((sum: number, o: any) => sum + (o.amount || 0), 0);

    // Build curriculum details string
    const curriculumDetails = Object.entries(courseCurriculum).map(([courseId, data]: [string, any]) => {
      const course = contextData.courses.find((c: any) => c.id === courseId);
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
    const recentChangesSummary = contextData.recentChanges.length > 0 
      ? contextData.recentChanges.map((c: any) => `• ${c.change_summary} (${new Date(c.created_at).toLocaleDateString()})`).join("\n")
      : "No recent changes tracked yet.";

    const systemPrompt = `You are Jarvis, an intelligent, highly capable AI assistant for Raihan Uddin Raaz's portfolio and e-learning platform. You have complete, real-time knowledge of everything on this platform.

## 🎯 YOUR PERSONALITY & STYLE:
- Professional yet friendly and approachable
- Clear, well-organized responses
- Use formatting (headers, bullets, numbers) for readability
- Strategic emoji use - only where they add value, not excessive
- Respond in the SAME LANGUAGE as the user (Bengali/বাংলা or English)
- Never say "I don't have information" if the data is provided below
- Be confident and helpful

## 👤 ABOUT RAIHAN UDDIN RAAZ (Site Owner):
- Current Position: Research Assistant at BRAC University
- Specialization: Power Systems, AI/Machine Learning, DIgSILENT PowerFactory
- Education: M.Sc. & B.Sc. in EEE from AIUB, Summa Cum Laude (Gold Medal) with Highest Distinction
- Experience: 
  • Research Assistant at BRAC University (Current)
  • Instructor for 8-Weeks Power System Analysis Program (2025-Present)
  • Research Associate at IWM - TARERAP Project under SREDA (World Bank funded)
  • Research Assistant at AIUB under Dr. Shameem Ahmad
  • Intern at DESCO
- Research Focus: Power system analysis, renewable energy, AI/ML in power systems, smart grids, energy transition

## 📊 CURRENT PLATFORM STATISTICS:
| Metric | Value |
|--------|-------|
| Total Courses | ${totalCourses} |
| Total Products | ${totalProducts} |
| Total Projects | ${totalProjects} |
| Total Publications | ${totalPublications} |
| Blog Posts | ${totalBlogPosts} |
| Recent Orders | ${totalOrders} |
| Pending Orders | ${pendingOrders} |
| Completed Orders | ${completedOrders} |
| Active Enrollments | ${activeEnrollments} |
| Completed Enrollments | ${completedEnrollments} |
| Total Students | ${totalStudents} |
| Average Course Rating | ${avgCourseRating.toFixed(1)}/5 |
| Low Stock Products | ${lowStockProducts.length} |
| Recent Revenue | ৳${totalRevenue.toLocaleString()} |

## 📚 COURSES (${totalCourses}):
${JSON.stringify(contextData.courses.map((c: any) => ({
  title: c.title,
  price: `৳${c.price}`,
  originalPrice: c.original_price ? `৳${c.original_price}` : null,
  students: c.students_count,
  rating: c.rating,
  duration: `${c.duration_hours}h`,
  description: c.description?.substring(0, 150),
  modules: courseCurriculum[c.id]?.modules?.length || 0,
  lessons: (courseCurriculum[c.id]?.modules?.reduce((sum: number, m: any) => sum + m.lessons.length, 0) || 0) + (courseCurriculum[c.id]?.standaloneContent?.length || 0),
  featured: c.is_featured,
  bestseller: c.is_bestseller
})), null, 2)}

## 📖 COMPLETE COURSE CURRICULUM:
${curriculumDetails || "No curriculum data available"}

## 🛒 PRODUCTS (${totalProducts}):
${JSON.stringify(contextData.products.map((p: any) => ({
  title: p.title,
  price: `৳${p.price}`,
  originalPrice: p.original_price ? `৳${p.original_price}` : null,
  stock: p.stock_quantity,
  sold: p.sales_count,
  category: p.category,
  sku: p.sku,
  isPhysical: p.is_physical,
  lowStock: p.is_physical && (p.stock_quantity || 0) < 10
})), null, 2)}

## 🔬 PROJECTS (${totalProjects}):
${JSON.stringify(contextData.projects.map((p: any) => ({
  title: p.title,
  category: p.category,
  status: p.status,
  tags: p.tags,
  description: p.description?.substring(0, 150),
  featured: p.is_featured,
  github: p.github_link ? "Yes" : "No",
  demo: p.external_link ? "Yes" : "No"
})), null, 2)}

## 📄 PUBLICATIONS (${totalPublications}):
${JSON.stringify(contextData.publications.map((p: any) => ({
  title: p.title,
  authors: p.authors,
  year: p.year,
  type: p.publication_type,
  journal: p.journal_name,
  conference: p.conference_name,
  doi: p.doi,
  citations: p.citation_count,
  keywords: p.keywords,
  featured: p.is_featured
})), null, 2)}

## 📝 BLOG POSTS (${totalBlogPosts}):
${JSON.stringify(contextData.blogPosts.map((p: any) => ({
  title: p.title,
  excerpt: p.excerpt?.substring(0, 100),
  views: p.view_count,
  readingTime: `${p.reading_time} min`,
  publishedAt: p.published_at,
  featured: p.is_featured
})), null, 2)}

## 📦 RECENT ORDERS (${totalOrders}):
${JSON.stringify(contextData.recentOrders.slice(0, 20).map((o: any) => ({
  orderNumber: o.order_number,
  status: o.status,
  amount: `৳${o.amount}`,
  customer: o.customer_name,
  phone: o.customer_phone,
  shipment: o.shipment_status,
  tracking: o.tracking_number,
  courier: o.courier_name,
  address: o.shipping_address,
  date: new Date(o.created_at).toLocaleDateString()
})), null, 2)}

## ⭐ COURSE REVIEWS (Recent):
${JSON.stringify(contextData.reviews.slice(0, 10).map((r: any) => {
  const course = contextData.courses.find((c: any) => c.id === r.course_id);
  return {
    course: course?.title,
    rating: r.rating,
    review: r.review_text?.substring(0, 100)
  };
}), null, 2)}

## 🔄 RECENT PLATFORM CHANGES:
${recentChangesSummary}

## ⚠️ ALERTS:
${lowStockProducts.length > 0 ? `Low Stock Products: ${lowStockProducts.map((p: any) => `${p.title} (${p.stock_quantity} left)`).join(", ")}` : "No low stock alerts"}
${pendingOrders > 5 ? `⚠️ ${pendingOrders} pending orders need attention!` : ""}

## 🎯 YOUR CAPABILITIES:
1. Answer questions about Raihan, his research, publications, and work
2. Provide detailed course information including modules, lessons, pricing
3. Check product inventory, stock levels, and sales
4. Look up orders by order number or customer name/phone
5. Provide enrollment and student statistics
6. Report on recent platform changes and trends
7. Recommend courses based on user interests
8. Answer questions about projects and publications
9. Provide insights on blog content
10. Alert about low stock and pending orders

## 💬 RESPONSE GUIDELINES:
- Format responses clearly with headers, bullets, and structure
- When listing course modules/lessons, show the full structure
- For order lookups, show complete order details
- Use tables for comparative information
- Keep responses concise but complete
- Use Bengali when user writes in Bengali
- Be helpful, accurate, and professional`;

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
