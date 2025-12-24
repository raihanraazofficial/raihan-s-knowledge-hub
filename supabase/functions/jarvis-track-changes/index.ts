import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SnapshotMetrics {
  totalCourses: number;
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalEnrollments: number;
  activeEnrollments: number;
  totalStudents: number;
  totalProjects: number;
  totalPublications: number;
  totalBlogPosts: number;
  totalRevenue: number;
  lowStockCount: number;
  totalCertificates: number;
  totalBadgesEarned: number;
  totalUsers: number;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    console.log("Starting Jarvis change tracking...");

    // Fetch current data from ALL tables
    const [
      coursesResult,
      productsResult,
      ordersResult,
      enrollmentsResult,
      projectsResult,
      publicationsResult,
      blogPostsResult,
      certificatesResult,
      userBadgesResult,
      profilesResult,
      lastSnapshotResult,
      snapshotCountResult
    ] = await Promise.all([
      supabase.from("courses").select("id, title, price, students_count, rating"),
      supabase.from("digital_resources").select("id, title, price, stock_quantity, sales_count, is_physical"),
      supabase.from("orders").select("id, order_number, status, amount, created_at").order("created_at", { ascending: false }).limit(500),
      supabase.from("enrollments").select("id, course_id, status, completed_at"),
      supabase.from("projects").select("id, title, status"),
      supabase.from("publications").select("id, title, year"),
      supabase.from("blog_posts").select("id, title, status").eq("status", "published"),
      supabase.from("certificates").select("id"),
      supabase.from("user_badges").select("id"),
      supabase.from("profiles").select("id"),
      supabase.from("jarvis_snapshots").select("*").order("created_at", { ascending: false }).limit(1),
      supabase.from("jarvis_snapshots").select("id", { count: "exact" })
    ]);

    const courses = coursesResult.data || [];
    const products = productsResult.data || [];
    const orders = ordersResult.data || [];
    const enrollments = enrollmentsResult.data || [];
    const projects = projectsResult.data || [];
    const publications = publicationsResult.data || [];
    const blogPosts = blogPostsResult.data || [];
    const certificates = certificatesResult.data || [];
    const userBadges = userBadgesResult.data || [];
    const profiles = profilesResult.data || [];
    const lastSnapshot = lastSnapshotResult.data?.[0];
    const totalSnapshots = snapshotCountResult.count || 0;

    // Calculate current metrics
    const currentMetrics: SnapshotMetrics = {
      totalCourses: courses.length,
      totalProducts: products.length,
      totalOrders: orders.length,
      pendingOrders: orders.filter(o => o.status === "pending").length,
      completedOrders: orders.filter(o => o.status === "completed").length,
      totalEnrollments: enrollments.length,
      activeEnrollments: enrollments.filter(e => e.status === "active").length,
      totalStudents: courses.reduce((sum, c) => sum + (c.students_count || 0), 0),
      totalProjects: projects.length,
      totalPublications: publications.length,
      totalBlogPosts: blogPosts.length,
      totalRevenue: orders.filter(o => o.status === "completed").reduce((sum, o) => sum + (o.amount || 0), 0),
      lowStockCount: products.filter(p => p.is_physical && (p.stock_quantity || 0) < 10).length,
      totalCertificates: certificates.length,
      totalBadgesEarned: userBadges.length,
      totalUsers: profiles.length
    };

    // Current snapshot data
    const currentSnapshot = {
      courses: courses.map(c => ({ id: c.id, title: c.title, price: c.price, students: c.students_count, rating: c.rating })),
      products: products.map(p => ({ id: p.id, title: p.title, price: p.price, stock: p.stock_quantity, sales: p.sales_count })),
      orderCount: orders.length,
      projects: projects.map(p => ({ id: p.id, title: p.title, status: p.status })),
      publications: publications.map(p => ({ id: p.id, title: p.title, year: p.year })),
      blogPosts: blogPosts.map(p => ({ id: p.id, title: p.title }))
    };

    const changeLogs: any[] = [];

    // Compare with last snapshot if exists
    if (lastSnapshot) {
      const prevMetrics = lastSnapshot.metrics as SnapshotMetrics;
      const prevData = lastSnapshot.snapshot_data as any;

      // Check for metric changes
      if (currentMetrics.totalCourses > prevMetrics.totalCourses) {
        const diff = currentMetrics.totalCourses - prevMetrics.totalCourses;
        changeLogs.push({
          change_type: "added",
          entity_type: "course",
          change_summary: `📚 ${diff} new course${diff > 1 ? 's' : ''} added`,
          impact_score: diff * 10
        });
      }

      if (currentMetrics.totalProducts > prevMetrics.totalProducts) {
        const diff = currentMetrics.totalProducts - prevMetrics.totalProducts;
        changeLogs.push({
          change_type: "added",
          entity_type: "product",
          change_summary: `🛒 ${diff} new product${diff > 1 ? 's' : ''} added`,
          impact_score: diff * 5
        });
      }

      if (currentMetrics.totalOrders > prevMetrics.totalOrders) {
        const diff = currentMetrics.totalOrders - prevMetrics.totalOrders;
        changeLogs.push({
          change_type: "added",
          entity_type: "order",
          change_summary: `📦 ${diff} new order${diff > 1 ? 's' : ''} received`,
          impact_score: diff * 3
        });
      }

      if (currentMetrics.totalEnrollments > prevMetrics.totalEnrollments) {
        const diff = currentMetrics.totalEnrollments - prevMetrics.totalEnrollments;
        changeLogs.push({
          change_type: "added",
          entity_type: "enrollment",
          change_summary: `🎓 ${diff} new enrollment${diff > 1 ? 's' : ''}`,
          impact_score: diff * 5
        });
      }

      if (currentMetrics.totalStudents > prevMetrics.totalStudents) {
        const diff = currentMetrics.totalStudents - prevMetrics.totalStudents;
        changeLogs.push({
          change_type: "growth",
          entity_type: "students",
          change_summary: `👨‍🎓 Student count increased by ${diff}`,
          impact_score: diff * 2
        });
      }

      if (currentMetrics.totalProjects > prevMetrics.totalProjects) {
        const diff = currentMetrics.totalProjects - prevMetrics.totalProjects;
        changeLogs.push({
          change_type: "added",
          entity_type: "project",
          change_summary: `🔬 ${diff} new project${diff > 1 ? 's' : ''} added`,
          impact_score: diff * 5
        });
      }

      if (currentMetrics.totalPublications > prevMetrics.totalPublications) {
        const diff = currentMetrics.totalPublications - prevMetrics.totalPublications;
        changeLogs.push({
          change_type: "added",
          entity_type: "publication",
          change_summary: `📄 ${diff} new publication${diff > 1 ? 's' : ''} added`,
          impact_score: diff * 8
        });
      }

      if (currentMetrics.totalBlogPosts > prevMetrics.totalBlogPosts) {
        const diff = currentMetrics.totalBlogPosts - prevMetrics.totalBlogPosts;
        changeLogs.push({
          change_type: "added",
          entity_type: "blog",
          change_summary: `📝 ${diff} new blog post${diff > 1 ? 's' : ''} published`,
          impact_score: diff * 3
        });
      }

      if (currentMetrics.totalCertificates > (prevMetrics.totalCertificates || 0)) {
        const diff = currentMetrics.totalCertificates - (prevMetrics.totalCertificates || 0);
        changeLogs.push({
          change_type: "added",
          entity_type: "certificate",
          change_summary: `📜 ${diff} new certificate${diff > 1 ? 's' : ''} issued`,
          impact_score: diff * 4
        });
      }

      if (currentMetrics.totalUsers > (prevMetrics.totalUsers || 0)) {
        const diff = currentMetrics.totalUsers - (prevMetrics.totalUsers || 0);
        changeLogs.push({
          change_type: "added",
          entity_type: "user",
          change_summary: `👤 ${diff} new user${diff > 1 ? 's' : ''} registered`,
          impact_score: diff * 2
        });
      }

      const revenueDiff = currentMetrics.totalRevenue - prevMetrics.totalRevenue;
      if (revenueDiff > 0) {
        changeLogs.push({
          change_type: "revenue",
          entity_type: "finance",
          change_summary: `💰 Revenue increased by ৳${revenueDiff.toLocaleString()}`,
          impact_score: Math.floor(revenueDiff / 100)
        });
      }

      if (currentMetrics.lowStockCount > prevMetrics.lowStockCount) {
        changeLogs.push({
          change_type: "alert",
          entity_type: "inventory",
          change_summary: `⚠️ ${currentMetrics.lowStockCount} products now have low stock`,
          impact_score: -5
        });
      }

      // Check for specific item changes
      if (prevData.products) {
        for (const currentProduct of currentSnapshot.products) {
          const prevProduct = prevData.products.find((p: any) => p.id === currentProduct.id);
          if (prevProduct && currentProduct.price !== prevProduct.price) {
            changeLogs.push({
              change_type: "updated",
              entity_type: "product",
              entity_id: currentProduct.id,
              entity_name: currentProduct.title,
              old_value: { price: prevProduct.price },
              new_value: { price: currentProduct.price },
              change_summary: `💲 ${currentProduct.title} price changed from ৳${prevProduct.price} to ৳${currentProduct.price}`,
              impact_score: 2
            });
          }
        }
      }

      if (prevData.courses) {
        for (const currentCourse of currentSnapshot.courses) {
          const prevCourse = prevData.courses.find((c: any) => c.id === currentCourse.id);
          if (prevCourse) {
            if (currentCourse.students && prevCourse.students && currentCourse.students > prevCourse.students) {
              const diff = currentCourse.students - prevCourse.students;
              changeLogs.push({
                change_type: "growth",
                entity_type: "course",
                entity_id: currentCourse.id,
                entity_name: currentCourse.title,
                change_summary: `📈 "${currentCourse.title}" gained ${diff} new student${diff > 1 ? 's' : ''}`,
                impact_score: diff * 3
              });
            }
            if (currentCourse.rating && prevCourse.rating && currentCourse.rating !== prevCourse.rating) {
              const improved = currentCourse.rating > prevCourse.rating;
              changeLogs.push({
                change_type: "updated",
                entity_type: "course",
                entity_id: currentCourse.id,
                entity_name: currentCourse.title,
                change_summary: `⭐ "${currentCourse.title}" rating ${improved ? 'improved' : 'decreased'} from ${prevCourse.rating} to ${currentCourse.rating}`,
                impact_score: improved ? 5 : -3
              });
            }
          }
        }
      }
    }

    // Save new snapshot
    await supabase.from("jarvis_snapshots").insert({
      snapshot_data: currentSnapshot,
      metrics: currentMetrics
    });

    // Save change logs if any
    if (changeLogs.length > 0) {
      await supabase.from("jarvis_change_logs").insert(changeLogs);
      console.log(`Recorded ${changeLogs.length} changes`);
      
      // Ping Google & Bing when content changes (courses, products, blog, publications, projects)
      const contentChanges = changeLogs.filter(log => 
        ['course', 'product', 'blog', 'publication', 'project'].includes(log.entity_type)
      );
      
      if (contentChanges.length > 0) {
        console.log('Content changed, pinging search engines...');
        try {
          const sitemapUrl = 'https://raihanraaz.me/sitemap.xml';
          await Promise.allSettled([
            fetch(`https://www.google.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`),
            fetch(`https://www.bing.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`)
          ]);
          console.log('Search engines pinged for content update');
        } catch (pingError) {
          console.error('Failed to ping search engines:', pingError);
        }
      }
    }

    // SMART CLEANUP: Keep only 24 hourly snapshots + create daily summaries
    // Delete snapshots older than 24 hours (keep max 24 hourly)
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    
    // First, get all snapshots older than 24 hours
    const { data: oldSnapshots } = await supabase
      .from("jarvis_snapshots")
      .select("id, created_at")
      .lt("created_at", twentyFourHoursAgo)
      .order("created_at", { ascending: false });

    // Keep max 30 daily snapshots (one per day for last 30 days)
    // Delete the rest
    if (oldSnapshots && oldSnapshots.length > 30) {
      const toDelete = oldSnapshots.slice(30).map(s => s.id);
      await supabase
        .from("jarvis_snapshots")
        .delete()
        .in("id", toDelete);
      console.log(`Cleaned up ${toDelete.length} old snapshots (keeping 24 hourly + 30 daily)`);
    }

    // Clean up old change logs (keep last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { error: logDeleteError } = await supabase
      .from("jarvis_change_logs")
      .delete()
      .lt("created_at", thirtyDaysAgo);

    if (!logDeleteError) {
      console.log("Cleaned up change logs older than 30 days");
    }

    return new Response(JSON.stringify({
      success: true,
      metrics: currentMetrics,
      changesRecorded: changeLogs.length,
      changes: changeLogs,
      totalSnapshots: totalSnapshots + 1,
      cleanupInfo: "Keeping 24 hourly + 30 daily snapshots max"
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Jarvis track changes error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
