import { useState, useCallback, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Bot, X, Send, Minimize2, Maximize2, Sparkles, ExternalLink, Download, BarChart3, FileText, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from "recharts";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ChartData {
  chartType: "bar" | "line" | "pie" | "area";
  title: string;
  data: { label: string; value: number }[];
  xAxis?: string;
  yAxis?: string;
}

interface ExportData {
  exportType: "csv" | "pdf";
  reportTitle: string;
  columns?: string[];
  rows?: string[][];
  sections?: { title: string; content: string }[];
  summary: string;
}

const CHAT_URL = "https://fwtmnqbugpqgbpetmgyg.supabase.co/functions/v1/jarvis-chat";

const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

// Parse special blocks from content
const parseSpecialBlocks = (content: string) => {
  const charts: ChartData[] = [];
  const exports: ExportData[] = [];
  
  // Parse chart blocks
  const chartRegex = /:::chart\s*([\s\S]*?):::/g;
  let match;
  while ((match = chartRegex.exec(content)) !== null) {
    try {
      const chartData = JSON.parse(match[1].trim());
      charts.push(chartData);
    } catch (e) {
      console.error("Failed to parse chart data:", e);
    }
  }

  // Parse export blocks
  const exportRegex = /:::export\s*([\s\S]*?):::/g;
  while ((match = exportRegex.exec(content)) !== null) {
    try {
      const exportData = JSON.parse(match[1].trim());
      exports.push(exportData);
    } catch (e) {
      console.error("Failed to parse export data:", e);
    }
  }

  // Remove special blocks from content for regular rendering
  const cleanContent = content
    .replace(/:::chart[\s\S]*?:::/g, '')
    .replace(/:::export[\s\S]*?:::/g, '')
    .trim();

  return { cleanContent, charts, exports };
};

// Chart renderer component
const ChartRenderer = ({ chart }: { chart: ChartData }) => {
  const chartData = chart.data.map(d => ({ name: d.label, value: d.value }));

  return (
    <div className="my-4 p-4 bg-muted/30 rounded-lg border border-border">
      <div className="flex items-center gap-2 mb-3">
        <BarChart3 className="h-4 w-4 text-amber-500" />
        <h4 className="font-semibold text-sm">{chart.title}</h4>
      </div>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          {chart.chartType === "line" ? (
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip contentStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: "hsl(var(--primary))" }} />
            </LineChart>
          ) : chart.chartType === "bar" ? (
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip contentStyle={{ fontSize: 12 }} />
              <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          ) : chart.chartType === "pie" ? (
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                outerRadius={60}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {chartData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          ) : (
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip contentStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
      {(chart.xAxis || chart.yAxis) && (
        <div className="flex justify-between text-xs text-muted-foreground mt-2">
          {chart.xAxis && <span>X: {chart.xAxis}</span>}
          {chart.yAxis && <span>Y: {chart.yAxis}</span>}
        </div>
      )}
    </div>
  );
};

// Export handler component
const ExportHandler = ({ exportData }: { exportData: ExportData }) => {
  const handleDownload = () => {
    if (exportData.exportType === "csv" && exportData.columns && exportData.rows) {
      // Generate CSV
      const csvContent = [
        exportData.columns.join(","),
        ...exportData.rows.map(row => row.map(cell => `"${cell}"`).join(","))
      ].join("\n");
      
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${exportData.reportTitle.replace(/\s+/g, "_")}.csv`;
      link.click();
      toast.success("CSV downloaded successfully!");
    } else if (exportData.exportType === "pdf") {
      // For PDF, we'll generate a printable HTML
      const printContent = `
        <html>
          <head>
            <title>${exportData.reportTitle}</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
              h1 { color: #f59e0b; border-bottom: 2px solid #f59e0b; padding-bottom: 10px; }
              h2 { color: #333; margin-top: 30px; }
              .section { margin-bottom: 20px; }
              .summary { background: #f5f5f5; padding: 15px; border-radius: 8px; margin-top: 30px; }
              table { width: 100%; border-collapse: collapse; margin: 20px 0; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background: #f59e0b; color: white; }
            </style>
          </head>
          <body>
            <h1>${exportData.reportTitle}</h1>
            ${exportData.sections?.map(s => `
              <div class="section">
                <h2>${s.title}</h2>
                <p>${s.content}</p>
              </div>
            `).join("") || ""}
            ${exportData.columns && exportData.rows ? `
              <table>
                <thead><tr>${exportData.columns.map(c => `<th>${c}</th>`).join("")}</tr></thead>
                <tbody>${exportData.rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody>
              </table>
            ` : ""}
            <div class="summary">
              <strong>Summary:</strong> ${exportData.summary}
            </div>
            <p style="margin-top: 40px; color: #666; font-size: 12px;">
              Generated by Jarvis AI • ${new Date().toLocaleDateString()}
            </p>
          </body>
        </html>
      `;
      
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(printContent);
        printWindow.document.close();
        printWindow.print();
        toast.success("PDF ready for printing!");
      }
    }
  };

  return (
    <div className="my-4 p-4 bg-gradient-to-r from-amber-500/10 to-orange-500/10 rounded-lg border border-amber-500/30">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {exportData.exportType === "csv" ? (
            <FileText className="h-4 w-4 text-green-500" />
          ) : (
            <TrendingUp className="h-4 w-4 text-red-500" />
          )}
          <div>
            <h4 className="font-semibold text-sm">{exportData.reportTitle}</h4>
            <p className="text-xs text-muted-foreground">{exportData.summary}</p>
          </div>
        </div>
        <Button size="sm" onClick={handleDownload} className="bg-amber-500 hover:bg-amber-600">
          <Download className="h-3 w-3 mr-1" />
          {exportData.exportType.toUpperCase()}
        </Button>
      </div>
      {exportData.columns && exportData.rows && exportData.rows.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="bg-muted">
                {exportData.columns.map((col, i) => (
                  <th key={i} className="px-2 py-1 text-left font-semibold">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {exportData.rows.slice(0, 5).map((row, i) => (
                <tr key={i} className="border-b border-border">
                  {row.map((cell, j) => (
                    <td key={j} className="px-2 py-1">{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {exportData.rows.length > 5 && (
            <p className="text-xs text-muted-foreground mt-2">
              Showing 5 of {exportData.rows.length} rows. Download for full data.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export function JarvisChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `👋 Hi! I'm **Jarvis**, your advanced AI analytics assistant.

I'm now more powerful with enhanced capabilities:

📊 **Data Analysis & Insights**
- Revenue trends & growth forecasting
- Course performance analytics
- Student engagement patterns
- Product sales optimization

📈 **Interactive Charts**
- Line, bar, pie, and area charts
- Real-time data visualization

📋 **Export Reports**
- CSV data exports
- PDF reports with summaries

🔍 **Deep Analytics**
- Quiz performance analysis
- Coupon effectiveness tracking
- User engagement metrics

Ask me anything like:
- "Show me revenue trends for last 6 months"
- "Which courses have the highest completion rate?"
- "Export a report of all pending orders"
- "Generate a chart of enrollments by month"

How can I help you today?`
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen && !isMinimized && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen, isMinimized]);

  const streamChat = useCallback(async (userMessages: Message[]) => {
    const resp = await fetch(CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ messages: userMessages }),
    });

    if (!resp.ok) {
      const errorData = await resp.json().catch(() => ({}));
      if (resp.status === 429) {
        throw new Error("Rate limit exceeded. Please try again in a moment.");
      }
      if (resp.status === 402) {
        throw new Error("AI service payment required.");
      }
      throw new Error(errorData.error || "Failed to get response");
    }

    if (!resp.body) throw new Error("No response body");

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let textBuffer = "";
    let assistantContent = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      textBuffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
        let line = textBuffer.slice(0, newlineIndex);
        textBuffer = textBuffer.slice(newlineIndex + 1);

        if (line.endsWith("\r")) line = line.slice(0, -1);
        if (line.startsWith(":") || line.trim() === "") continue;
        if (!line.startsWith("data: ")) continue;

        const jsonStr = line.slice(6).trim();
        if (jsonStr === "[DONE]") break;

        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content as string | undefined;
          if (content) {
            assistantContent += content;
            setMessages(prev => {
              const last = prev[prev.length - 1];
              if (last?.role === "assistant" && prev.length > 1) {
                return prev.map((m, i) => 
                  i === prev.length - 1 ? { ...m, content: assistantContent } : m
                );
              }
              return [...prev, { role: "assistant", content: assistantContent }];
            });
          }
        } catch {
          textBuffer = line + "\n" + textBuffer;
          break;
        }
      }
    }

    return assistantContent;
  }, []);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    try {
      await streamChat(newMessages.filter(m => m.role === "user" || m.content !== messages[0].content));
    } catch (error) {
      console.error("Chat error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to get response");
      setMessages(prev => [
        ...prev,
        { role: "assistant", content: "Sorry, I encountered an error. Please try again." }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const renderMessage = (message: Message) => {
    if (message.role === "user") {
      return <span className="whitespace-pre-wrap">{message.content}</span>;
    }

    const { cleanContent, charts, exports } = parseSpecialBlocks(message.content);

    return (
      <div className="jarvis-markdown prose prose-sm dark:prose-invert max-w-none">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            p: ({ children }) => <p className="mb-3 last:mb-0 leading-relaxed">{children}</p>,
            ul: ({ children }) => <ul className="list-disc pl-4 mb-3 space-y-1.5">{children}</ul>,
            ol: ({ children }) => <ol className="list-decimal pl-4 mb-3 space-y-1.5">{children}</ol>,
            li: ({ children }) => <li className="text-sm leading-relaxed">{children}</li>,
            strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
            em: ({ children }) => <em className="italic">{children}</em>,
            h1: ({ children }) => <h1 className="text-base font-bold mb-3 mt-4 first:mt-0 pb-1 border-b border-amber-500/30">{children}</h1>,
            h2: ({ children }) => <h2 className="text-sm font-bold mb-2 mt-4 first:mt-0 text-amber-600 dark:text-amber-400">{children}</h2>,
            h3: ({ children }) => <h3 className="text-sm font-semibold mb-1.5 mt-3 first:mt-0">{children}</h3>,
            code: ({ children }) => (
              <code className="bg-amber-500/10 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded text-xs font-mono">{children}</code>
            ),
            pre: ({ children }) => (
              <pre className="bg-muted-foreground/10 p-3 rounded-lg my-3 overflow-x-auto text-xs border border-border">{children}</pre>
            ),
            blockquote: ({ children }) => (
              <blockquote className="border-l-3 border-amber-500 pl-4 italic my-3 bg-amber-500/5 py-2 rounded-r">{children}</blockquote>
            ),
            a: ({ children, href }) => {
              const isInternal = href?.startsWith('/');
              return (
                <a 
                  href={href} 
                  className="text-amber-600 dark:text-amber-400 hover:underline inline-flex items-center gap-1 font-medium" 
                  target={isInternal ? "_self" : "_blank"} 
                  rel={isInternal ? undefined : "noopener noreferrer"}
                >
                  {children}
                  {!isInternal && <ExternalLink className="h-3 w-3 inline-block" />}
                </a>
              );
            },
            hr: () => <hr className="my-4 border-border" />,
            table: ({ children }) => (
              <div className="overflow-x-auto my-3">
                <table className="min-w-full text-xs border border-border rounded">{children}</table>
              </div>
            ),
            thead: ({ children }) => <thead className="bg-muted">{children}</thead>,
            th: ({ children }) => <th className="px-2 py-1.5 text-left font-semibold border-b border-border">{children}</th>,
            td: ({ children }) => <td className="px-2 py-1.5 border-b border-border">{children}</td>,
          }}
        >
          {cleanContent}
        </ReactMarkdown>
        
        {/* Render charts */}
        {charts.map((chart, index) => (
          <ChartRenderer key={`chart-${index}`} chart={chart} />
        ))}
        
        {/* Render exports */}
        {exports.map((exp, index) => (
          <ExportHandler key={`export-${index}`} exportData={exp} />
        ))}
      </div>
    );
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 z-50"
        size="icon"
      >
        <Bot className="h-6 w-6" />
      </Button>
    );
  }

  return (
    <Card className={cn(
      "fixed bottom-6 right-6 z-50 shadow-2xl border-amber-500/20 transition-all duration-300",
      isMinimized ? "w-72 h-14" : "w-[480px] h-[600px]"
    )}>
      <CardHeader className="p-3 border-b bg-gradient-to-r from-amber-500/10 to-orange-500/10 flex flex-row items-center justify-between space-y-0">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-sm flex items-center gap-1">
              Jarvis
              <span className="text-xs px-1.5 py-0.5 bg-amber-500/20 text-amber-600 rounded-full">Pro</span>
            </h3>
            <p className="text-xs text-muted-foreground">Advanced AI Analytics • Made by RR</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setIsMinimized(!isMinimized)}
          >
            {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setIsOpen(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      {!isMinimized && (
        <CardContent className="p-0 flex flex-col h-[calc(100%-56px)]">
          <ScrollArea className="flex-1 p-4" ref={scrollRef}>
            <div className="space-y-4">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={cn(
                    "flex",
                    message.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[95%] rounded-lg px-3 py-2 text-sm",
                      message.role === "user"
                        ? "bg-amber-500 text-white"
                        : "bg-muted"
                    )}
                  >
                    {renderMessage(message)}
                  </div>
                </div>
              ))}
              {isLoading && messages[messages.length - 1]?.role === "user" && (
                <div className="flex justify-start">
                  <div className="bg-muted rounded-lg px-3 py-2 text-sm">
                    <div className="flex gap-1 items-center">
                      <span className="animate-bounce">●</span>
                      <span className="animate-bounce" style={{ animationDelay: "0.1s" }}>●</span>
                      <span className="animate-bounce" style={{ animationDelay: "0.2s" }}>●</span>
                      <span className="text-xs text-muted-foreground ml-2">Analyzing data...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="p-3 border-t">
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask for analytics, charts, or reports..."
                disabled={isLoading}
                className="flex-1"
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                size="icon"
                className="bg-amber-500 hover:bg-amber-600"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex gap-1 mt-2 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-6 px-2"
                onClick={() => setInput("Show me revenue trends for last 6 months")}
              >
                📈 Revenue
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-6 px-2"
                onClick={() => setInput("Which courses have the best completion rate?")}
              >
                🎓 Courses
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-6 px-2"
                onClick={() => setInput("Export pending orders as CSV")}
              >
                📋 Export
              </Button>
            </div>
            <p className="text-center text-xs text-muted-foreground mt-2">Powered by Jarvis • Made by RR</p>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
