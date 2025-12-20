import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { exportToCSV } from '@/lib/export';
import { AdminAIInsights } from '@/components/ai/AdminAIInsights';
import { 
  Package, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle,
  BarChart3,
  DollarSign,
  ShoppingCart,
  Download,
  FileText,
  Calendar,
  RefreshCw
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { RotateCcw, RefreshCcw } from 'lucide-react';
const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export default function AdminInventoryAnalytics() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Sync sales counts from verified orders
  const syncSalesMutation = useMutation({
    mutationFn: async () => {
      // Get all verified orders for products
      const { data: verifiedOrders, error: ordersError } = await supabase
        .from('orders')
        .select('product_id, product_type')
        .eq('status', 'verified')
        .in('product_type', ['product', 'digital']);

      if (ordersError) throw ordersError;

      // Count orders per product
      const salesCounts: Record<string, number> = {};
      (verifiedOrders || []).forEach(order => {
        salesCounts[order.product_id] = (salesCounts[order.product_id] || 0) + 1;
      });

      // Update each product's sales_count
      for (const [productId, count] of Object.entries(salesCounts)) {
        await supabase
          .from('digital_resources')
          .update({ sales_count: count })
          .eq('id', productId);
      }

      return Object.keys(salesCounts).length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ['inventory-analytics-products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      toast({ title: 'Sales synced', description: `Updated sales counts for ${count} products.` });
    },
    onError: (error: Error) => {
      toast({ title: 'Sync failed', description: error.message, variant: 'destructive' });
    },
  });

  const { data: products, isLoading } = useQuery({
    queryKey: ['inventory-analytics-products'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('digital_resources')
        .select('*')
        .order('sales_count', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: salesData } = useQuery({
    queryKey: ['inventory-sales-data'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('product_sales')
        .select('*, digital_resources(title)')
        .order('sold_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  const { data: inventoryLogs } = useQuery({
    queryKey: ['inventory-logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_logs')
        .select('*, digital_resources(title)')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  // Calculate return and replacement stats from inventory logs
  const returnStats = inventoryLogs?.reduce((acc, log) => {
    if (log.change_type === 'return') {
      acc.totalReturns += 1;
      acc.returnedUnits += log.quantity_change || 0;
    } else if (log.change_type === 'replacement') {
      acc.totalReplacements += 1;
      acc.replacementUnits += Math.abs(log.quantity_change || 0);
    }
    return acc;
  }, { totalReturns: 0, returnedUnits: 0, totalReplacements: 0, replacementUnits: 0 }) || { totalReturns: 0, returnedUnits: 0, totalReplacements: 0, replacementUnits: 0 };

  // Return/replacement by product
  const returnByProduct = inventoryLogs?.reduce((acc, log) => {
    if (log.change_type === 'return' || log.change_type === 'replacement') {
      const productName = log.digital_resources?.title || 'Unknown';
      if (!acc[productName]) {
        acc[productName] = { name: productName, returns: 0, replacements: 0 };
      }
      if (log.change_type === 'return') {
        acc[productName].returns += 1;
      } else {
        acc[productName].replacements += 1;
      }
    }
    return acc;
  }, {} as Record<string, { name: string; returns: number; replacements: number }>) || {};
  const returnByProductData = Object.values(returnByProduct);

  const handleExportCSV = async () => {
    try {
      if (!products || products.length === 0) {
        toast({ title: 'No data', description: 'No products found.', variant: 'destructive' });
        return;
      }

      // Filter products by created date if needed
      const filteredProducts = products.filter(p => {
        const createdAt = new Date(p.created_at || '');
        return createdAt >= new Date(startDate) && createdAt <= new Date(endDate + 'T23:59:59');
      });

      // Comprehensive CSV data with all metrics
      const csvData = (filteredProducts.length > 0 ? filteredProducts : products).map((p: any) => {
        const totalInvestment = ((p.stock_quantity || 0) + (p.sales_count || 0)) * (p.cost_price || 0);
        const revenue = (p.sales_count || 0) * p.price;
        const cost = (p.sales_count || 0) * (p.cost_price || 0);
        const profit = revenue - cost;
        const margin = revenue > 0 ? (profit / revenue * 100) : 0;
        const unitsToBreakeven = (p.cost_price || 0) > 0 
          ? Math.max(0, Math.ceil(totalInvestment / (p.price - (p.cost_price || 0))) - (p.sales_count || 0))
          : 0;
        const hasReachedBreakeven = (p.sales_count || 0) * (p.price - (p.cost_price || 0)) >= totalInvestment;
        
        return {
          'Product Name': p.title,
          'SKU': p.sku || '-',
          'Category': p.category || 'Uncategorized',
          'Type': p.is_physical ? 'Physical' : 'Digital',
          'Price': p.price,
          'Cost Price': p.cost_price || 0,
          'Stock Quantity': p.stock_quantity || 0,
          'Low Stock Threshold': p.low_stock_threshold || 5,
          'Units Sold': p.sales_count || 0,
          'Total Revenue': revenue,
          'Total Cost': cost,
          'Total Profit': profit,
          'Profit Margin %': margin.toFixed(2),
          'Total Investment': totalInvestment,
          'Units to Breakeven': unitsToBreakeven,
          'Reached Breakeven': hasReachedBreakeven ? 'Yes' : 'No',
          'Stock Status': (p.stock_quantity || 0) === 0 ? 'Out of Stock' : 
                          (p.stock_quantity || 0) <= (p.low_stock_threshold || 5) ? 'Low Stock' : 'In Stock',
          'Created At': p.created_at ? new Date(p.created_at).toLocaleDateString() : '-',
        };
      });

      exportToCSV(csvData, `inventory-report-${startDate}-to-${endDate}`);
      toast({ title: 'CSV exported successfully' });
      setExportDialogOpen(false);
    } catch (err: any) {
      toast({ title: 'Export failed', description: err.message, variant: 'destructive' });
    }
  };

  const handleExportPDF = async () => {
    if (!products || products.length === 0) {
      toast({ title: 'No data', description: 'No products found.', variant: 'destructive' });
      return;
    }

    // Calculate summary metrics
    const totalProductsCount = products.length;
    const physicalCount = products.filter(p => p.is_physical).length;
    const digitalCount = totalProductsCount - physicalCount;
    const totalStockValue = products.reduce((sum, p) => sum + (p.stock_quantity || 0), 0);
    const totalSalesValue = products.reduce((sum, p) => sum + (p.sales_count || 0), 0);
    const totalRevenueValue = products.reduce((sum, p) => sum + ((p.sales_count || 0) * p.price), 0);
    const totalCostValue = products.reduce((sum, p) => sum + ((p.sales_count || 0) * (p.cost_price || 0)), 0);
    const totalProfitValue = totalRevenueValue - totalCostValue;
    const outOfStock = products.filter(p => p.is_physical && (p.stock_quantity || 0) === 0).length;
    const lowStock = products.filter(p => p.is_physical && (p.stock_quantity || 0) > 0 && (p.stock_quantity || 0) <= (p.low_stock_threshold || 5)).length;

    // Best and worst
    const bestSellingProducts = [...products].sort((a, b) => (b.sales_count || 0) - (a.sales_count || 0)).slice(0, 5);
    const worstSellingProducts = [...products].sort((a, b) => (a.sales_count || 0) - (b.sales_count || 0)).slice(0, 5);
    const mostProfitableProducts = [...products]
      .sort((a, b) => ((b.sales_count || 0) * (b.price - (b.cost_price || 0))) - ((a.sales_count || 0) * (a.price - (a.cost_price || 0))))
      .slice(0, 5);

    // Category data
    const categoryDataMap = products.reduce((acc, p) => {
      const cat = p.category || 'Uncategorized';
      if (!acc[cat]) acc[cat] = { name: cat, sales: 0, revenue: 0, cost: 0, profit: 0 };
      acc[cat].sales += p.sales_count || 0;
      acc[cat].revenue += (p.sales_count || 0) * p.price;
      acc[cat].cost += (p.sales_count || 0) * (p.cost_price || 0);
      acc[cat].profit += (p.sales_count || 0) * (p.price - (p.cost_price || 0));
      return acc;
    }, {} as Record<string, { name: string; sales: number; revenue: number; cost: number; profit: number }>);
    const categoryArray = Object.values(categoryDataMap);

    // Generate comprehensive PDF HTML
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Inventory Report ${startDate} to ${endDate}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
          h1 { color: #1a1a2e; border-bottom: 3px solid #4a90d9; padding-bottom: 10px; }
          h2 { color: #4a90d9; margin-top: 30px; border-bottom: 1px solid #ddd; padding-bottom: 5px; }
          .meta { color: #666; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 12px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #4a90d9; color: white; font-weight: bold; }
          tr:nth-child(even) { background-color: #f9f9f9; }
          .positive { color: #22c55e; font-weight: bold; }
          .negative { color: #ef4444; font-weight: bold; }
          .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 30px; }
          .summary-card { background: #f5f5f5; padding: 15px; border-radius: 8px; text-align: center; }
          .summary-card h3 { margin: 0 0 10px 0; font-size: 14px; color: #666; }
          .summary-card .value { font-size: 24px; font-weight: bold; color: #1a1a2e; }
          .summary-card .subtext { font-size: 11px; color: #888; }
          .charts-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-top: 20px; }
          .chart-box { background: #fafafa; padding: 15px; border-radius: 8px; border: 1px solid #ddd; }
          .bar { height: 20px; background: #4a90d9; border-radius: 4px; margin: 5px 0; }
          @media print { .summary-grid { display: block; } .summary-card { display: inline-block; width: 22%; margin: 1%; } }
        </style>
      </head>
      <body>
        <h1>📊 Inventory Analytics Report</h1>
        <div class="meta">
          <p><strong>Period:</strong> ${startDate} to ${endDate}</p>
          <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
        </div>
        
        <h2>📈 Summary Overview</h2>
        <div class="summary-grid">
          <div class="summary-card">
            <h3>Total Products</h3>
            <div class="value">${totalProductsCount}</div>
            <div class="subtext">${physicalCount} physical, ${digitalCount} digital</div>
          </div>
          <div class="summary-card">
            <h3>Total Revenue</h3>
            <div class="value positive">৳${totalRevenueValue.toLocaleString()}</div>
            <div class="subtext">from ${totalSalesValue} units sold</div>
          </div>
          <div class="summary-card">
            <h3>Total Cost</h3>
            <div class="value">৳${totalCostValue.toLocaleString()}</div>
            <div class="subtext">cost of goods sold</div>
          </div>
          <div class="summary-card">
            <h3>Total Profit</h3>
            <div class="value ${totalProfitValue >= 0 ? 'positive' : 'negative'}">৳${totalProfitValue.toLocaleString()}</div>
            <div class="subtext">${totalRevenueValue > 0 ? (totalProfitValue / totalRevenueValue * 100).toFixed(1) : 0}% margin</div>
          </div>
        </div>

        <div class="summary-grid">
          <div class="summary-card">
            <h3>Stock on Hand</h3>
            <div class="value">${totalStockValue}</div>
            <div class="subtext">units in inventory</div>
          </div>
          <div class="summary-card">
            <h3>Out of Stock</h3>
            <div class="value ${outOfStock > 0 ? 'negative' : ''}">${outOfStock}</div>
            <div class="subtext">products unavailable</div>
          </div>
          <div class="summary-card">
            <h3>Low Stock</h3>
            <div class="value" style="color: #f59e0b">${lowStock}</div>
            <div class="subtext">needs restock</div>
          </div>
          <div class="summary-card">
            <h3>Avg Margin</h3>
            <div class="value">${products.length ? (products.reduce((sum, p) => sum + (p.price > 0 ? ((p.price - (p.cost_price || 0)) / p.price) * 100 : 0), 0) / products.length).toFixed(1) : 0}%</div>
            <div class="subtext">profit margin</div>
          </div>
        </div>

        <h2>🏆 Top 5 Best Selling Products</h2>
        <table>
          <thead>
            <tr><th>#</th><th>Product</th><th>Units Sold</th><th>Revenue</th><th>Profit</th></tr>
          </thead>
          <tbody>
            ${bestSellingProducts.map((p, i) => `
              <tr>
                <td>${i + 1}</td>
                <td>${p.title}</td>
                <td>${p.sales_count || 0}</td>
                <td>৳${((p.sales_count || 0) * p.price).toLocaleString()}</td>
                <td class="${(p.sales_count || 0) * (p.price - (p.cost_price || 0)) >= 0 ? 'positive' : 'negative'}">৳${((p.sales_count || 0) * (p.price - (p.cost_price || 0))).toLocaleString()}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <h2>⚠️ Top 5 Worst Selling Products</h2>
        <table>
          <thead>
            <tr><th>#</th><th>Product</th><th>Units Sold</th><th>Stock</th><th>Status</th></tr>
          </thead>
          <tbody>
            ${worstSellingProducts.map((p, i) => `
              <tr>
                <td>${i + 1}</td>
                <td>${p.title}</td>
                <td>${p.sales_count || 0}</td>
                <td>${p.stock_quantity || 0}</td>
                <td>Needs promotion</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <h2>💰 Top 5 Most Profitable Products</h2>
        <table>
          <thead>
            <tr><th>#</th><th>Product</th><th>Unit Profit</th><th>Total Profit</th><th>Margin</th></tr>
          </thead>
          <tbody>
            ${mostProfitableProducts.map((p, i) => {
              const unitProfit = p.price - (p.cost_price || 0);
              const totalProfit = (p.sales_count || 0) * unitProfit;
              const margin = p.price > 0 ? (unitProfit / p.price * 100) : 0;
              return `
              <tr>
                <td>${i + 1}</td>
                <td>${p.title}</td>
                <td>৳${unitProfit.toLocaleString()}</td>
                <td class="positive">৳${totalProfit.toLocaleString()}</td>
                <td>${margin.toFixed(1)}%</td>
              </tr>
            `;}).join('')}
          </tbody>
        </table>

        <h2>📂 Sales by Category</h2>
        <table>
          <thead>
            <tr><th>Category</th><th>Units Sold</th><th>Revenue</th><th>Cost</th><th>Profit</th><th>Margin</th></tr>
          </thead>
          <tbody>
            ${categoryArray.sort((a, b) => b.profit - a.profit).map(cat => `
              <tr>
                <td>${cat.name}</td>
                <td>${cat.sales}</td>
                <td>৳${cat.revenue.toLocaleString()}</td>
                <td>৳${cat.cost.toLocaleString()}</td>
                <td class="${cat.profit >= 0 ? 'positive' : 'negative'}">৳${cat.profit.toLocaleString()}</td>
                <td>${cat.revenue > 0 ? (cat.profit / cat.revenue * 100).toFixed(1) : 0}%</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <h2>📦 Complete Product Inventory</h2>
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Type</th>
              <th>Price</th>
              <th>Cost</th>
              <th>Stock</th>
              <th>Sold</th>
              <th>Revenue</th>
              <th>Profit</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${products.map(p => {
              const revenue = (p.sales_count || 0) * p.price;
              const cost = (p.sales_count || 0) * (p.cost_price || 0);
              const profit = revenue - cost;
              const status = (p.stock_quantity || 0) === 0 ? 'Out of Stock' : 
                            (p.stock_quantity || 0) <= (p.low_stock_threshold || 5) ? 'Low Stock' : 'In Stock';
              return `
              <tr>
                <td>${p.title}</td>
                <td>${p.category || 'Uncategorized'}</td>
                <td>${p.is_physical ? 'Physical' : 'Digital'}</td>
                <td>৳${p.price.toLocaleString()}</td>
                <td>৳${(p.cost_price || 0).toLocaleString()}</td>
                <td>${p.stock_quantity || 0}</td>
                <td>${p.sales_count || 0}</td>
                <td>৳${revenue.toLocaleString()}</td>
                <td class="${profit >= 0 ? 'positive' : 'negative'}">৳${profit.toLocaleString()}</td>
                <td>${status}</td>
              </tr>
            `;}).join('')}
          </tbody>
        </table>

        ${returnStats.totalReturns > 0 || returnStats.totalReplacements > 0 ? `
        <h2>🔄 Returns & Replacements Summary</h2>
        <div class="summary-grid">
          <div class="summary-card">
            <h3>Total Returns</h3>
            <div class="value" style="color: #f59e0b">${returnStats.totalReturns}</div>
            <div class="subtext">+${returnStats.returnedUnits} units returned to stock</div>
          </div>
          <div class="summary-card">
            <h3>Total Replacements</h3>
            <div class="value" style="color: #3b82f6">${returnStats.totalReplacements}</div>
            <div class="subtext">-${returnStats.replacementUnits} units shipped</div>
          </div>
          <div class="summary-card">
            <h3>Net Stock Impact</h3>
            <div class="value ${returnStats.returnedUnits - returnStats.replacementUnits >= 0 ? 'positive' : 'negative'}">${returnStats.returnedUnits - returnStats.replacementUnits >= 0 ? '+' : ''}${returnStats.returnedUnits - returnStats.replacementUnits}</div>
            <div class="subtext">units from returns/replacements</div>
          </div>
        </div>
        ${Object.keys(returnByProduct).length > 0 ? `
        <table>
          <thead>
            <tr><th>Product</th><th>Returns</th><th>Replacements</th><th>Net Impact</th></tr>
          </thead>
          <tbody>
            ${Object.values(returnByProduct).map((item: any) => `
              <tr>
                <td>${item.name}</td>
                <td style="color: #f59e0b; font-weight: bold">${item.returns}</td>
                <td style="color: #3b82f6; font-weight: bold">${item.replacements}</td>
                <td class="${item.returns - item.replacements >= 0 ? 'positive' : 'negative'}">${item.returns - item.replacements > 0 ? '+' : ''}${item.returns - item.replacements}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        ` : ''}
        ` : ''}

        ${inventoryLogs && inventoryLogs.length > 0 ? `
        <h2>📋 Recent Inventory Activity</h2>
        <table>
          <thead>
            <tr><th>Date</th><th>Product</th><th>Type</th><th>Change</th><th>Stock</th><th>Notes</th></tr>
          </thead>
          <tbody>
            ${inventoryLogs.slice(0, 20).map((log: any) => `
              <tr>
                <td>${new Date(log.created_at).toLocaleDateString()}</td>
                <td>${log.digital_resources?.title || 'Unknown'}</td>
                <td style="${log.change_type === 'return' ? 'color: #f59e0b' : log.change_type === 'replacement' ? 'color: #3b82f6' : ''}">${log.change_type}</td>
                <td class="${log.quantity_change > 0 ? 'positive' : 'negative'}">${log.quantity_change > 0 ? '+' : ''}${log.quantity_change}</td>
                <td>${log.previous_quantity} → ${log.new_quantity}</td>
                <td>${log.notes || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        ` : ''}

        <div style="margin-top: 40px; text-align: center; color: #999; font-size: 11px;">
          <p>Generated by Inventory Analytics System • ${new Date().toLocaleString()}</p>
        </div>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => printWindow.print(), 500);
    }
    toast({ title: 'PDF generated - use print dialog to save' });
    setExportDialogOpen(false);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32" />)}
        </div>
      </div>
    );
  }

  const totalProducts = products?.length || 0;
  const totalStock = products?.reduce((sum, p) => sum + (p.stock_quantity || 0), 0) || 0;
  const totalSales = products?.reduce((sum, p) => sum + (p.sales_count || 0), 0) || 0;
  const totalRevenue = products?.reduce((sum, p) => sum + ((p.sales_count || 0) * p.price), 0) || 0;
  const totalCost = products?.reduce((sum, p) => sum + ((p.sales_count || 0) * (p.cost_price || 0)), 0) || 0;
  const totalProfit = totalRevenue - totalCost;
  const avgMargin = products?.length 
    ? (products.reduce((sum, p) => sum + (p.price > 0 ? ((p.price - (p.cost_price || 0)) / p.price) * 100 : 0), 0) / products.length) 
    : 0;
  const lowStockProducts = products?.filter(p => p.is_physical && (p.stock_quantity || 0) <= (p.low_stock_threshold || 5)) || [];
  const outOfStockProducts = products?.filter(p => p.is_physical && (p.stock_quantity || 0) === 0) || [];

  // Best and worst selling
  const bestSelling = products?.slice(0, 5) || [];
  const worstSelling = [...(products || [])].sort((a, b) => (a.sales_count || 0) - (b.sales_count || 0)).slice(0, 5);

  // Most profitable
  const mostProfitable = [...(products || [])]
    .sort((a, b) => ((b.sales_count || 0) * (b.price - (b.cost_price || 0))) - ((a.sales_count || 0) * (a.price - (a.cost_price || 0))))
    .slice(0, 5);

  // Category breakdown
  const categoryData = products?.reduce((acc, p) => {
    const cat = p.category || 'Uncategorized';
    if (!acc[cat]) acc[cat] = { name: cat, value: 0, revenue: 0, cost: 0, profit: 0 };
    acc[cat].value += p.sales_count || 0;
    acc[cat].revenue += (p.sales_count || 0) * p.price;
    acc[cat].cost += (p.sales_count || 0) * (p.cost_price || 0);
    acc[cat].profit += (p.sales_count || 0) * (p.price - (p.cost_price || 0));
    return acc;
  }, {} as Record<string, { name: string; value: number; revenue: number; cost: number; profit: number }>);
  const categoryChartData = Object.values(categoryData || {});

  // Sales by product for bar chart
  const salesBarData = bestSelling.map(p => ({
    name: p.title.substring(0, 20) + (p.title.length > 20 ? '...' : ''),
    sales: p.sales_count || 0,
    revenue: (p.sales_count || 0) * p.price,
    profit: (p.sales_count || 0) * (p.price - (p.cost_price || 0)),
  }));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold">Inventory Analytics</h2>
          <p className="text-muted-foreground">Track inventory, sales performance, and product insights</p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => syncSalesMutation.mutate()}
            disabled={syncSalesMutation.isPending}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${syncSalesMutation.isPending ? 'animate-spin' : ''}`} />
            Sync Sales
          </Button>
          <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Export Report
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Export Inventory Report
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="start-date">Start Date</Label>
                    <Input
                      id="start-date"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="end-date">End Date</Label>
                    <Input
                      id="end-date"
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleExportCSV} className="flex-1">
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                  <Button onClick={handleExportPDF} variant="outline" className="flex-1">
                    <FileText className="h-4 w-4 mr-2" />
                    Export PDF
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalProducts}</div>
            <p className="text-xs text-muted-foreground">{products?.filter(p => p.is_physical).length} physical</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">৳{totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">from {totalSales} units sold</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">৳{totalCost.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">cost of goods sold</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Profit</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totalProfit >= 0 ? 'text-emerald-600' : 'text-destructive'}`}>
              ৳{totalProfit.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">avg margin: {avgMargin.toFixed(1)}%</p>
          </CardContent>
        </Card>
      </div>

      {/* Inventory Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Stock</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStock.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">units in inventory</p>
          </CardContent>
        </Card>
        <Card className={lowStockProducts.length > 0 ? 'border-amber-500' : ''}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock</CardTitle>
            <AlertTriangle className={`h-4 w-4 ${lowStockProducts.length > 0 ? 'text-amber-500' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${lowStockProducts.length > 0 ? 'text-amber-500' : ''}`}>
              {lowStockProducts.length}
            </div>
            <p className="text-xs text-muted-foreground">products need restock</p>
          </CardContent>
        </Card>
        <Card className={outOfStockProducts.length > 0 ? 'border-destructive' : ''}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Out of Stock</CardTitle>
            <AlertTriangle className={`h-4 w-4 ${outOfStockProducts.length > 0 ? 'text-destructive' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${outOfStockProducts.length > 0 ? 'text-destructive' : ''}`}>
              {outOfStockProducts.length}
            </div>
            <p className="text-xs text-muted-foreground">products unavailable</p>
          </CardContent>
        </Card>
        <Card className="border-amber-500/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Returns</CardTitle>
            <RotateCcw className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-500">{returnStats.totalReturns}</div>
            <p className="text-xs text-muted-foreground">+{returnStats.returnedUnits} units returned</p>
          </CardContent>
        </Card>
        <Card className="border-blue-500/50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Replacements</CardTitle>
            <RefreshCcw className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-500">{returnStats.totalReplacements}</div>
            <p className="text-xs text-muted-foreground">-{returnStats.replacementUnits} units sent</p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      {(lowStockProducts.length > 0 || outOfStockProducts.length > 0) && (
        <div className="grid md:grid-cols-2 gap-4">
          {outOfStockProducts.length > 0 && (
            <Card className="border-destructive">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-5 w-5" />
                  Out of Stock ({outOfStockProducts.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {outOfStockProducts.slice(0, 5).map(p => (
                    <div key={p.id} className="flex items-center justify-between">
                      <span className="font-medium">{p.title}</span>
                      <Badge variant="destructive">0 units</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
          {lowStockProducts.length > 0 && (
            <Card className="border-amber-500">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-amber-500">
                  <AlertTriangle className="h-5 w-5" />
                  Low Stock ({lowStockProducts.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {lowStockProducts.slice(0, 5).map(p => (
                    <div key={p.id} className="flex items-center justify-between">
                      <span className="font-medium">{p.title}</span>
                      <Badge variant="outline" className="text-amber-500">{p.stock_quantity} left</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-500" />
              Top Selling Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={{}} className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesBarData} layout="vertical">
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="sales" fill="hsl(var(--chart-1))" radius={4} />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sales by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={{}} className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {categoryChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <ChartTooltip content={<ChartTooltipContent />} />
                </PieChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* Best vs Most Profitable */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-500" />
              Best Selling Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Sales</TableHead>
                  <TableHead>Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bestSelling.map((p, idx) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-bold">{idx + 1}</TableCell>
                    <TableCell>{p.title}</TableCell>
                    <TableCell>{p.sales_count || 0}</TableCell>
                    <TableCell>৳{((p.sales_count || 0) * p.price).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-emerald-500" />
              Most Profitable Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Margin</TableHead>
                  <TableHead>Total Profit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mostProfitable.map((p, idx) => {
                  const profit = (p.sales_count || 0) * (p.price - (p.cost_price || 0));
                  const margin = p.price > 0 ? ((p.price - (p.cost_price || 0)) / p.price * 100).toFixed(1) : 0;
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-bold">{idx + 1}</TableCell>
                      <TableCell>{p.title}</TableCell>
                      <TableCell>
                        <Badge variant={Number(margin) >= 30 ? 'default' : 'outline'}>{margin}%</Badge>
                      </TableCell>
                      <TableCell className="text-emerald-600 font-medium">৳{profit.toLocaleString()}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Category Profit Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Profit by Category</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Units Sold</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Profit</TableHead>
                <TableHead>Margin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categoryChartData
                .sort((a, b) => b.profit - a.profit)
                .map(cat => (
                  <TableRow key={cat.name}>
                    <TableCell className="font-medium">{cat.name}</TableCell>
                    <TableCell>{cat.value}</TableCell>
                    <TableCell>৳{cat.revenue.toLocaleString()}</TableCell>
                    <TableCell>৳{cat.cost.toLocaleString()}</TableCell>
                    <TableCell className={cat.profit >= 0 ? 'text-emerald-600 font-bold' : 'text-destructive font-bold'}>
                      ৳{cat.profit.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant={cat.revenue > 0 && (cat.profit / cat.revenue * 100) >= 30 ? 'default' : 'outline'}>
                        {cat.revenue > 0 ? (cat.profit / cat.revenue * 100).toFixed(1) : 0}%
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Worst Selling */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-amber-500" />
            Worst Selling Products
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Sales</TableHead>
                <TableHead>Suggestion</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {worstSelling.map((p, idx) => (
                <TableRow key={p.id}>
                  <TableCell className="font-bold">{idx + 1}</TableCell>
                  <TableCell>{p.title}</TableCell>
                  <TableCell>{p.sales_count || 0}</TableCell>
                  <TableCell>
                    <Badge variant="outline">Needs promotion</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Returns & Replacements Analytics */}
      {(returnStats.totalReturns > 0 || returnStats.totalReplacements > 0) && (
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RotateCcw className="h-5 w-5 text-amber-500" />
                Returns & Replacements by Product
              </CardTitle>
            </CardHeader>
            <CardContent>
              {returnByProductData.length > 0 ? (
                <ChartContainer config={{}} className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={returnByProductData} layout="vertical">
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="returns" fill="hsl(var(--chart-4))" name="Returns" radius={4} />
                      <Bar dataKey="replacements" fill="hsl(var(--chart-2))" name="Replacements" radius={4} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              ) : (
                <p className="text-center text-muted-foreground py-8">No return/replacement data yet</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RefreshCcw className="h-5 w-5 text-blue-500" />
                Return & Replacement Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Returns</TableHead>
                    <TableHead>Replacements</TableHead>
                    <TableHead>Net Impact</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {returnByProductData.slice(0, 10).map((item) => (
                    <TableRow key={item.name}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>
                        <Badge className="bg-amber-500">{item.returns}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className="bg-blue-500">{item.replacements}</Badge>
                      </TableCell>
                      <TableCell className={item.returns - item.replacements >= 0 ? 'text-emerald-500' : 'text-destructive'}>
                        {item.returns - item.replacements > 0 ? '+' : ''}{item.returns - item.replacements} units
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Inventory Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Inventory Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {inventoryLogs && inventoryLogs.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Change</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventoryLogs.map((log: any) => (
                  <TableRow key={log.id}>
                    <TableCell>{new Date(log.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>{log.digital_resources?.title || 'Unknown'}</TableCell>
                    <TableCell>
                      <Badge 
                        variant={log.change_type === 'sale' ? 'destructive' : 'default'}
                        className={
                          log.change_type === 'return' ? 'bg-amber-500' : 
                          log.change_type === 'replacement' ? 'bg-blue-500' : ''
                        }
                      >
                        {log.change_type}
                      </Badge>
                    </TableCell>
                    <TableCell className={log.quantity_change > 0 ? 'text-emerald-500' : 'text-destructive'}>
                      {log.quantity_change > 0 ? '+' : ''}{log.quantity_change}
                    </TableCell>
                    <TableCell>{log.previous_quantity} → {log.new_quantity}</TableCell>
                    <TableCell className="text-muted-foreground">{log.notes || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-center text-muted-foreground py-8">No inventory activity yet</p>
          )}
        </CardContent>
      </Card>

      {/* AI Insights */}
      {products && (
        <AdminAIInsights
          analyticsType="inventory"
          data={{
            totalProducts: products.length,
            physicalProducts: products.filter(p => p.is_physical).length,
            digitalProducts: products.filter(p => !p.is_physical).length,
            outOfStock: products.filter(p => p.is_physical && (p.stock_quantity || 0) === 0).length,
            lowStock: products.filter(p => p.is_physical && (p.stock_quantity || 0) > 0 && (p.stock_quantity || 0) <= (p.low_stock_threshold || 5)).length,
            totalStockValue: products.reduce((sum, p) => sum + ((p.stock_quantity || 0) * (p.cost_price || 0)), 0),
            totalSales: products.reduce((sum, p) => sum + (p.sales_count || 0), 0),
            topProducts: products.slice(0, 5).map(p => ({ title: p.title, sales: p.sales_count || 0, stock: p.stock_quantity || 0 })),
            returnStats,
          }}
        />
      )}
    </div>
  );
}
