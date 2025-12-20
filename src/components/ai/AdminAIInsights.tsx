import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sparkles, RefreshCw, TrendingUp, AlertTriangle, CheckCircle, Lightbulb } from 'lucide-react';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface AdminAIInsightsProps {
  analyticsType: 'overview' | 'revenue' | 'orders' | 'inventory' | 'engagement' | 'referral' | 'coupon' | 'students' | 'general';
  data: Record<string, any>;
  className?: string;
}

const CHAT_URL = "https://fwtmnqbugpqgbpetmgyg.supabase.co/functions/v1/jarvis-chat";

const ANALYTICS_PROMPTS: Record<string, string> = {
  overview: `As a business analytics AI, analyze the following platform overview data and provide actionable insights:

**Data:**
{data}

Please provide:
1. **Performance Summary**: How is the platform performing overall?
2. **Top Opportunities** (3-5 points): What actions can immediately improve results?
3. **Areas of Concern**: Any metrics that need attention?
4. **Strategic Recommendations**: Long-term suggestions for growth.

Be specific, data-driven, and actionable. Use numbers from the data.`,

  revenue: `As a revenue analytics expert, analyze the following revenue data:

**Data:**
{data}

Please provide:
1. **Revenue Trend Analysis**: What patterns do you see?
2. **Growth Opportunities** (3-5 specific actions): How to increase revenue?
3. **Product/Course Performance**: Which are performing best/worst?
4. **Pricing Recommendations**: Any pricing strategy suggestions?
5. **Forecasting**: What to expect next month based on trends?

Be specific with numbers and percentages.`,

  orders: `As an e-commerce analytics expert, analyze the following order data:

**Data:**
{data}

Please provide:
1. **Order Performance**: Overview of order metrics
2. **Conversion Insights**: Any patterns in pending vs verified orders?
3. **Customer Behavior**: What does the data tell about buying patterns?
4. **Operational Improvements**: How to reduce pending orders and improve verification?
5. **Sales Tactics**: Recommendations to boost order volume.`,

  inventory: `As an inventory management expert, analyze the following inventory data:

**Data:**
{data}

Please provide:
1. **Stock Status Overview**: Current inventory health
2. **Restock Alerts**: Products that need immediate attention
3. **Sales Velocity Analysis**: Fast vs slow moving products
4. **Inventory Optimization**: How to improve stock management
5. **Demand Forecasting**: Predictions based on current trends`,

  engagement: `As a user engagement analyst, analyze the following engagement data:

**Data:**
{data}

Please provide:
1. **Engagement Health**: Overall user engagement status
2. **Most Engaging Content**: What's working well?
3. **Drop-off Points**: Where are users losing interest?
4. **Retention Strategies**: How to improve user retention
5. **Content Recommendations**: What content to create next`,

  referral: `As a growth marketing expert, analyze the following referral program data:

**Data:**
{data}

Please provide:
1. **Referral Program Health**: How effective is the program?
2. **Top Referrers**: Who are the best advocates?
3. **Conversion Optimization**: How to improve referral conversions
4. **Incentive Recommendations**: Are current rewards effective?
5. **Growth Strategies**: How to scale the referral program`,

  coupon: `As a promotional analytics expert, analyze the following coupon data:

**Data:**
{data}

Please provide:
1. **Coupon Performance**: Which coupons are most effective?
2. **ROI Analysis**: Are discounts profitable?
3. **Usage Patterns**: When and how are coupons used?
4. **Optimization Tips**: How to improve coupon strategy
5. **New Promotion Ideas**: Creative discount strategies`,

  students: `As an educational analytics expert, analyze the following student progress data:

**Data:**
{data}

Please provide:
1. **Learning Progress Overview**: How are students performing?
2. **Engagement Patterns**: Most and least engaging content
3. **At-Risk Students**: Who needs intervention?
4. **Course Improvements**: Which courses need updates?
5. **Success Strategies**: How to improve completion rates`,

  general: `As a business intelligence analyst, analyze the following data:

**Data:**
{data}

Please provide:
1. **Key Insights**: What does the data tell us?
2. **Actionable Recommendations** (3-5 points): What to do next?
3. **Areas of Improvement**: What needs attention?
4. **Growth Opportunities**: Where can we expand?

Be specific and data-driven.`
};

export function AdminAIInsights({ analyticsType, data, className }: AdminAIInsightsProps) {
  const [insights, setInsights] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);

  const generateInsights = useCallback(async () => {
    setLoading(true);
    setInsights('');

    const promptTemplate = ANALYTICS_PROMPTS[analyticsType] || ANALYTICS_PROMPTS.general;
    const dataString = JSON.stringify(data, null, 2);
    const prompt = promptTemplate.replace('{data}', dataString);

    try {
      const resp = await fetch(CHAT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: prompt }]
        }),
      });

      if (!resp.ok || !resp.body) {
        throw new Error('Failed to get AI response');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = '';
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;

          try {
            const parsed = JSON.parse(jsonStr);
            const contentChunk = parsed.choices?.[0]?.delta?.content;
            if (contentChunk) {
              fullContent += contentChunk;
              setInsights(fullContent);
            }
          } catch {
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }

      setHasGenerated(true);
    } catch (error) {
      console.error('AI Insights error:', error);
      setInsights('Unable to generate insights at this time. Please try again later.');
    } finally {
      setLoading(false);
    }
  }, [analyticsType, data]);

  return (
    <Card className={cn("border-amber-500/20 bg-gradient-to-br from-amber-500/5 to-orange-500/5", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="h-8 w-8 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span>Jarvis AI Insights</span>
            <Badge variant="secondary" className="text-xs capitalize">{analyticsType} • Made by RR</Badge>
          </CardTitle>
          {hasGenerated && (
            <Button
              variant="outline"
              size="sm"
              onClick={generateInsights}
              disabled={loading}
              className="text-xs"
            >
              <RefreshCw className={cn("h-3 w-3 mr-1", loading && "animate-spin")} />
              Refresh
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {!hasGenerated && !loading ? (
          <div className="text-center py-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-r from-amber-500/20 to-orange-500/20 flex items-center justify-center">
              <Lightbulb className="h-8 w-8 text-amber-500" />
            </div>
            <h3 className="font-semibold mb-2">Get AI-Powered Recommendations</h3>
            <p className="text-muted-foreground text-sm mb-4 max-w-md mx-auto">
              Jarvis will analyze your {analyticsType} data and provide actionable insights to improve your business performance.
            </p>
            <Button
              onClick={generateInsights}
              className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Generate AI Insights
            </Button>
          </div>
        ) : loading && !insights ? (
          <div className="space-y-3 py-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <RefreshCw className="h-4 w-4 animate-spin" />
              Analyzing your data...
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : (
          <ScrollArea className="max-h-[500px]">
            <div className="prose prose-sm dark:prose-invert max-w-none pr-4">
              <ReactMarkdown 
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({ children }) => (
                    <h3 className="text-lg font-bold mb-3 mt-4 first:mt-0 flex items-center gap-2 text-amber-600 dark:text-amber-400">
                      <TrendingUp className="h-5 w-5" />
                      {children}
                    </h3>
                  ),
                  h2: ({ children }) => (
                    <h4 className="text-base font-bold mb-2 mt-4 text-foreground">
                      {children}
                    </h4>
                  ),
                  h3: ({ children }) => (
                    <h5 className="text-sm font-semibold mb-2 mt-3 text-foreground">
                      {children}
                    </h5>
                  ),
                  p: ({ children }) => <p className="mb-3 text-sm leading-relaxed">{children}</p>,
                  ul: ({ children }) => <ul className="list-disc pl-4 mb-3 space-y-1.5">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal pl-4 mb-3 space-y-1.5">{children}</ol>,
                  li: ({ children }) => <li className="text-sm leading-relaxed">{children}</li>,
                  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
                  blockquote: ({ children }) => (
                    <blockquote className="border-l-4 border-amber-500 pl-4 italic my-3 bg-amber-500/5 py-2 rounded-r text-sm">
                      {children}
                    </blockquote>
                  ),
                }}
              >
                {insights}
              </ReactMarkdown>
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
