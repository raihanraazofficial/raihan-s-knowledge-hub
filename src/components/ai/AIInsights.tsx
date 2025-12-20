import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Sparkles, RefreshCw, Lightbulb, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface AIInsightsProps {
  type: 'course' | 'product' | 'blog';
  title: string;
  description?: string;
  content?: string;
  extraContext?: string;
  className?: string;
}

const CHAT_URL = "https://fwtmnqbugpqgbpetmgyg.supabase.co/functions/v1/jarvis-chat";

export function AIInsights({ type, title, description, content, extraContext, className }: AIInsightsProps) {
  const [summary, setSummary] = useState<string>('');
  const [suggestions, setSuggestions] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);

  const generateInsights = useCallback(async () => {
    setLoading(true);
    setSummary('');
    setSuggestions('');

    const typeLabel = type === 'course' ? 'course' : type === 'product' ? 'product' : 'blog post';
    const prompt = `You are analyzing a ${typeLabel} titled "${title}".

${description ? `Description: ${description}` : ''}
${content ? `Content preview: ${content.substring(0, 1500)}...` : ''}
${extraContext ? `Additional context: ${extraContext}` : ''}

Please provide:
1. **Quick Summary** (2-3 sentences): A concise summary of what this ${typeLabel} offers.
2. **Key Takeaways** (3-5 bullet points): The main benefits or learning points.
3. **Who Should ${type === 'blog' ? 'Read' : 'Get'} This**: Target audience description.
4. **Related Recommendations**: What else might interest someone viewing this.

Keep it friendly, helpful, and concise. Use emojis sparingly for visual appeal.`;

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
              setSummary(fullContent);
            }
          } catch {
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }

      setHasGenerated(true);
      setExpanded(true);
    } catch (error) {
      console.error('AI Insights error:', error);
      setSummary('Unable to generate insights at this time. Please try again later.');
    } finally {
      setLoading(false);
    }
  }, [type, title, description, content, extraContext]);

  return (
    <Card className={cn("border-amber-500/20 bg-gradient-to-br from-amber-500/5 to-orange-500/5", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="h-8 w-8 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span>AI Insights</span>
            <Badge variant="secondary" className="text-xs">Powered by Jarvis • Made by RR</Badge>
          </CardTitle>
          {hasGenerated && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded(!expanded)}
              className="h-8 w-8 p-0"
            >
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {!hasGenerated && !loading ? (
          <div className="text-center py-4">
            <p className="text-muted-foreground text-sm mb-4">
              Get AI-powered summary and insights about this {type}
            </p>
            <Button
              onClick={generateInsights}
              className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Generate Insights
            </Button>
          </div>
        ) : loading ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <RefreshCw className="h-4 w-4 animate-spin" />
              Analyzing...
            </div>
            {summary && (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {summary}
                </ReactMarkdown>
              </div>
            )}
            {!summary && (
              <>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-5/6" />
              </>
            )}
          </div>
        ) : expanded ? (
          <div className="space-y-4">
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <ReactMarkdown 
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({ children }) => <h3 className="text-base font-bold mb-2 text-amber-600 dark:text-amber-400">{children}</h3>,
                  h2: ({ children }) => <h4 className="text-sm font-bold mb-2 text-amber-600 dark:text-amber-400">{children}</h4>,
                  p: ({ children }) => <p className="mb-2 text-sm leading-relaxed">{children}</p>,
                  ul: ({ children }) => <ul className="list-disc pl-4 mb-2 space-y-1">{children}</ul>,
                  li: ({ children }) => <li className="text-sm">{children}</li>,
                  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
                }}
              >
                {summary}
              </ReactMarkdown>
            </div>
            <div className="flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={generateInsights}
                className="text-xs"
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                Regenerate
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="ghost"
            className="w-full text-muted-foreground text-sm"
            onClick={() => setExpanded(true)}
          >
            <Lightbulb className="h-4 w-4 mr-2" />
            Show AI Insights
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
