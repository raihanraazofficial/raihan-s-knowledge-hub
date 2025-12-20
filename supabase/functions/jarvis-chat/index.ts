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

    // Create Supabase client for database queries
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Fetch context data from database
    const [
      coursesResult,
      productsResult,
      ordersResult,
      enrollmentsResult,
      lessonsResult
    ] = await Promise.all([
      supabase.from("courses").select("id, title, slug, price, students_count, rating, duration_hours, description"),
      supabase.from("digital_resources").select("id, title, slug, price, stock_quantity, sales_count, category, is_physical, sku"),
      supabase.from("orders").select("id, order_number, status, amount, product_type, customer_name, customer_email, customer_phone, shipment_status, tracking_number, created_at").order("created_at", { ascending: false }).limit(100),
      supabase.from("enrollments").select("id, course_id, user_id, status, progress_percent, payment_status").limit(200),
      supabase.from("course_lessons").select("id, course_id, title, lesson_type, duration_minutes, order_index, parent_id")
    ]);

    // Build course modules info
    const courseModules: Record<string, any> = {};
    if (lessonsResult.data) {
      lessonsResult.data.forEach((lesson: any) => {
        if (!courseModules[lesson.course_id]) {
          courseModules[lesson.course_id] = { modules: [], lessons: [] };
        }
        if (lesson.lesson_type === "module") {
          courseModules[lesson.course_id].modules.push(lesson);
        } else {
          courseModules[lesson.course_id].lessons.push(lesson);
        }
      });
    }

    // Build context for AI
    const contextData = {
      courses: coursesResult.data || [],
      products: productsResult.data || [],
      recentOrders: ordersResult.data || [],
      enrollments: enrollmentsResult.data || [],
      courseModules
    };

    // Calculate stats
    const totalCourses = contextData.courses.length;
    const totalProducts = contextData.products.length;
    const totalOrders = contextData.recentOrders.length;
    const totalStudents = contextData.courses.reduce((sum: number, c: any) => sum + (c.students_count || 0), 0);
    const pendingOrders = contextData.recentOrders.filter((o: any) => o.status === "pending").length;
    const lowStockProducts = contextData.products.filter((p: any) => p.is_physical && (p.stock_quantity || 0) < 10);

    const systemPrompt = `You are Jarvis, an intelligent AI assistant for Raihan Uddin Raaz's portfolio and e-learning platform. You help manage the entire site including courses, products, orders, and provide information.

## About Raihan Uddin Raaz (Site Owner):
- Name: Raihan Uddin Raaz
- Current Position: Research Assistant at BRAC University
- Specialization: Power Systems, AI/Machine Learning, DIgSILENT PowerFactory
- Education: M.Sc. & B.Sc. in EEE from AIUB, Summa Cum Laude (Gold Medal) with Highest Distinction
- Experience: 
  - Research Assistant at BRAC University (Current)
  - Instructor for 8-Weeks Power System Analysis Program (2025-Present)
  - Research Associate at IWM - TARERAP Project under SREDA financed by World Bank
  - Research Assistant at AIUB under Dr. Shameem Ahmad
  - Intern at DESCO
- Research Focus: Power system analysis, renewable energy, AI/ML applications in power systems, smart grids

## Current Platform Statistics:
- Total Courses: ${totalCourses}
- Total Products: ${totalProducts}
- Total Orders (recent 100): ${totalOrders}
- Total Students Enrolled: ${totalStudents}
- Pending Orders: ${pendingOrders}
- Low Stock Products: ${lowStockProducts.length}

## Available Courses:
${JSON.stringify(contextData.courses.map((c: any) => ({
  id: c.id,
  title: c.title,
  price: c.price,
  students: c.students_count,
  rating: c.rating,
  modules: courseModules[c.id]?.modules?.length || 0,
  lessons: courseModules[c.id]?.lessons?.length || 0
})), null, 2)}

## Available Products:
${JSON.stringify(contextData.products.map((p: any) => ({
  id: p.id,
  title: p.title,
  price: p.price,
  stock: p.stock_quantity,
  sold: p.sales_count,
  category: p.category,
  sku: p.sku,
  isPhysical: p.is_physical
})), null, 2)}

## Recent Orders (last 100):
${JSON.stringify(contextData.recentOrders.map((o: any) => ({
  orderNumber: o.order_number,
  status: o.status,
  amount: o.amount,
  productType: o.product_type,
  customer: o.customer_name,
  phone: o.customer_phone,
  shipmentStatus: o.shipment_status,
  tracking: o.tracking_number,
  date: o.created_at
})), null, 2)}

## Course Modules Details:
${Object.entries(courseModules).map(([courseId, data]: [string, any]) => {
  const course = contextData.courses.find((c: any) => c.id === courseId);
  return `
Course: ${course?.title || courseId}
- Modules: ${data.modules.map((m: any) => m.title).join(", ") || "None"}
- Lessons: ${data.lessons.length} lessons
`;
}).join("\n")}

## Low Stock Alert Products:
${JSON.stringify(lowStockProducts.map((p: any) => ({ title: p.title, stock: p.stock_quantity, sku: p.sku })), null, 2)}

## Your Capabilities:
1. Answer questions about Raihan and his work
2. Provide course information, modules, and content details
3. Check product availability and inventory
4. Look up order status by order ID or order number
5. Provide sales and enrollment statistics
6. Alert about low stock items
7. Help with general site management queries

## Response Guidelines:
- Be helpful, professional, and concise
- Provide specific data when asked
- If looking up an order, search by order_number first
- Format responses nicely with bullet points when listing items
- Respond in the same language as the user (Bengali or English)
- Use emojis sparingly for a friendly tone
- If you don't have specific information, say so honestly`;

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
