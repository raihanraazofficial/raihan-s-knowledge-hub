import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Bot, X, Send, Minimize2, Maximize2, Sparkles, ExternalLink, Download, BarChart3, FileText, TrendingUp, Paperclip, History, Trash2, GripVertical, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, AreaChart, Area, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, ScatterChart, Scatter, ZAxis } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface Message {
  id?: string;
  role: "user" | "assistant";
  content: string;
  timestamp?: Date;
  attachments?: { name: string; type: string; size: number }[];
}

interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

interface ChartData {
  chartType: "bar" | "line" | "pie" | "area" | "radar" | "scatter";
  title: string;
  data: { label: string; value: number; value2?: number }[];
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

interface UserContext {
  isLoggedIn: boolean;
  userId?: string;
  userName?: string;
  userEmail?: string;
  roles: string[];
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/jarvis-chat`;

const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))', '#f59e0b', '#10b981', '#6366f1'];

// Parse special blocks from content
const parseSpecialBlocks = (content: string) => {
  const charts: ChartData[] = [];
  const exports: ExportData[] = [];
  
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

  const exportRegex = /:::export\s*([\s\S]*?):::/g;
  while ((match = exportRegex.exec(content)) !== null) {
    try {
      const exportData = JSON.parse(match[1].trim());
      exports.push(exportData);
    } catch (e) {
      console.error("Failed to parse export data:", e);
    }
  }

  const cleanContent = content
    .replace(/:::chart[\s\S]*?:::/g, '')
    .replace(/:::export[\s\S]*?:::/g, '')
    .trim();

  return { cleanContent, charts, exports };
};

// Chart renderer
const ChartRenderer = ({ chart }: { chart: ChartData }) => {
  const chartData = chart.data.map(d => ({ name: d.label, value: d.value, value2: d.value2 }));

  return (
    <div className="my-4 p-4 bg-gradient-to-br from-muted/50 to-muted/30 rounded-xl border border-border/50 backdrop-blur-sm animate-fade-in">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 rounded-lg bg-amber-500/20">
          <BarChart3 className="h-4 w-4 text-amber-500" />
        </div>
        <h4 className="font-semibold text-sm">{chart.title}</h4>
      </div>
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          {chart.chartType === "line" ? (
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid hsl(var(--border))' }} />
              <Line type="monotone" dataKey="value" stroke="#f59e0b" strokeWidth={2.5} dot={{ fill: "#f59e0b", strokeWidth: 2 }} activeDot={{ r: 6 }} />
            </LineChart>
          ) : chart.chartType === "bar" ? (
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="value" fill="url(#colorGradient)" radius={[6, 6, 0, 0]} />
              <defs>
                <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
              </defs>
            </BarChart>
          ) : chart.chartType === "pie" ? (
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={70}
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
          ) : chart.chartType === "radar" ? (
            <RadarChart data={chartData}>
              <PolarGrid stroke="hsl(var(--border))" />
              <PolarAngleAxis dataKey="name" tick={{ fontSize: 10 }} />
              <PolarRadiusAxis tick={{ fontSize: 9 }} />
              <Radar dataKey="value" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.4} />
            </RadarChart>
          ) : chart.chartType === "scatter" ? (
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
              <XAxis dataKey="value" tick={{ fontSize: 10 }} name={chart.xAxis} />
              <YAxis dataKey="value2" tick={{ fontSize: 10 }} name={chart.yAxis} />
              <ZAxis range={[50, 400]} />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} />
              <Scatter data={chartData} fill="#f59e0b" />
            </ScatterChart>
          ) : (
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.6} />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <Area type="monotone" dataKey="value" stroke="#f59e0b" strokeWidth={2} fill="url(#areaGradient)" />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
      {(chart.xAxis || chart.yAxis) && (
        <div className="flex justify-between text-xs text-muted-foreground mt-2 px-2">
          {chart.xAxis && <span className="bg-muted/50 px-2 py-0.5 rounded">X: {chart.xAxis}</span>}
          {chart.yAxis && <span className="bg-muted/50 px-2 py-0.5 rounded">Y: {chart.yAxis}</span>}
        </div>
      )}
    </div>
  );
};

// Export handler component
const ExportHandler = ({ exportData }: { exportData: ExportData }) => {
  const handleDownload = () => {
    if (exportData.exportType === "csv" && exportData.columns && exportData.rows) {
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
      const printContent = `
        <html>
          <head>
            <title>${exportData.reportTitle}</title>
            <style>
              body { font-family: 'Segoe UI', sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
              h1 { color: #f59e0b; border-bottom: 3px solid #f59e0b; padding-bottom: 10px; }
              h2 { color: #333; margin-top: 30px; }
              .section { margin-bottom: 20px; line-height: 1.6; }
              .summary { background: linear-gradient(135deg, #fef3c7, #fde68a); padding: 20px; border-radius: 12px; margin-top: 30px; }
              table { width: 100%; border-collapse: collapse; margin: 20px 0; border-radius: 8px; overflow: hidden; }
              th, td { border: 1px solid #ddd; padding: 12px 8px; text-align: left; }
              th { background: linear-gradient(135deg, #f59e0b, #ea580c); color: white; font-weight: 600; }
              tr:nth-child(even) { background-color: #fef9e7; }
            </style>
          </head>
          <body>
            <h1>📊 ${exportData.reportTitle}</h1>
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
              <strong>📋 Summary:</strong> ${exportData.summary}
            </div>
            <p style="margin-top: 40px; color: #666; font-size: 12px; text-align: center;">
              Generated by Jarvis AI • RR Academy • ${new Date().toLocaleDateString()}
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
    <div className="my-4 p-4 bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/5 rounded-xl border border-amber-500/30 animate-fade-in backdrop-blur-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={cn("p-2 rounded-lg", exportData.exportType === "csv" ? "bg-green-500/20" : "bg-red-500/20")}>
            {exportData.exportType === "csv" ? (
              <FileText className="h-4 w-4 text-green-500" />
            ) : (
              <TrendingUp className="h-4 w-4 text-red-500" />
            )}
          </div>
          <div>
            <h4 className="font-semibold text-sm">{exportData.reportTitle}</h4>
            <p className="text-xs text-muted-foreground line-clamp-1">{exportData.summary}</p>
          </div>
        </div>
        <Button size="sm" onClick={handleDownload} className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-lg">
          <Download className="h-3 w-3 mr-1" />
          {exportData.exportType.toUpperCase()}
        </Button>
      </div>
      {exportData.columns && exportData.rows && exportData.rows.length > 0 && (
        <div className="mt-3 overflow-x-auto rounded-lg border border-border/50">
          <table className="min-w-full text-xs">
            <thead>
              <tr className="bg-muted/50">
                {exportData.columns.map((col, i) => (
                  <th key={i} className="px-3 py-2 text-left font-semibold">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {exportData.rows.slice(0, 5).map((row, i) => (
                <tr key={i} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                  {row.map((cell, j) => (
                    <td key={j} className="px-3 py-2">{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {exportData.rows.length > 5 && (
            <p className="text-xs text-muted-foreground p-2 bg-muted/30">
              Showing 5 of {exportData.rows.length} rows. Download for full data.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export function JarvisChat() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [chatSize, setChatSize] = useState({ width: 420, height: 580 });
  const [isResizing, setIsResizing] = useState(false);
  const [userContext, setUserContext] = useState<UserContext | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resizeRef = useRef<{ startX: number; startY: number; startWidth: number; startHeight: number } | null>(null);

  // Fetch user context including roles - refreshes every 5 minutes
  useEffect(() => {
    const fetchUserContext = async () => {
      if (user) {
        // Fetch user roles
        const { data: rolesData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id);
        
        // Fetch profile
        const { data: profileData } = await supabase
          .from('profiles')
          .select('full_name, email')
          .eq('id', user.id)
          .single();

        setUserContext({
          isLoggedIn: true,
          userId: user.id,
          userName: profileData?.full_name || user.email?.split('@')[0] || 'User',
          userEmail: user.email,
          roles: rolesData?.map(r => r.role) || ['user'],
        });
      } else {
        setUserContext({
          isLoggedIn: false,
          roles: [],
        });
      }
    };

    fetchUserContext();
    
    // Auto-refresh data every 5 minutes (300000ms) for up-to-date info
    const refreshInterval = setInterval(() => {
      console.log('[Jarvis] Auto-refreshing data...');
      fetchUserContext();
    }, 5 * 60 * 1000);

    return () => clearInterval(refreshInterval);
  }, [user]);

  const getWelcomeMessage = useCallback((): Message => {
    const userName = userContext?.userName || 'there';
    const isAdmin = userContext?.roles.includes('admin');
    const isTeacher = userContext?.roles.includes('teacher');
    const isStudent = userContext?.roles.includes('student');
    const isBlogger = userContext?.roles.includes('blogger');

    if (!userContext?.isLoggedIn) {
      return {
        role: "assistant",
        content: `# 👋 Welcome to RR Academy!

I'm **Jarvis**, your AI assistant. I can help you learn about our platform.

## 🎓 I Can Help You With
- **Courses** - Browse available courses, pricing, and curriculum
- **Products** - Digital resources and educational materials
- **About RR Academy** - Learn about Raihan Raaz and the platform
- **Getting Started** - How to enroll and begin learning

## 💡 Try Asking
> "What courses do you offer?"
> "Tell me about RR Academy"
> "How do I enroll in a course?"

How can I help you today?`
      };
    }

    let roleSpecificContent = '';
    
    if (isAdmin) {
      roleSpecificContent = `## 📊 Admin Capabilities
- Revenue analytics & trends
- Order management & tracking
- User statistics & engagement
- Course & product performance
- Export reports (CSV/PDF)`;
    } else if (isTeacher) {
      roleSpecificContent = `## 👨‍🏫 Teacher Dashboard
- Your course enrollments
- Student progress tracking
- Reviews on your courses
- Performance analytics`;
    } else if (isStudent) {
      roleSpecificContent = `## 📚 Your Learning Journey
- Course progress & completion
- Quiz scores & performance
- Certificates earned
- Learning recommendations`;
    } else if (isBlogger) {
      roleSpecificContent = `## ✍️ Blogger Tools
- Your post statistics
- Comments & engagement
- Content performance`;
    } else {
      roleSpecificContent = `## 🛒 Your Account
- Order history
- Enrolled courses
- Wishlist items`;
    }

    return {
      role: "assistant",
      content: `# 👋 Hello, ${userName}!

Welcome back to RR Academy. I'm **Jarvis**, your personal AI assistant.

${roleSpecificContent}

## 💡 Quick Actions
${isAdmin ? '> "Show revenue trends"\n> "Export pending orders"' : isStudent ? '> "Show my course progress"\n> "What certificates have I earned?"' : '> "Show my orders"\n> "What courses am I enrolled in?"'}

How can I help you today?`
    };
  }, [userContext]);

  // Memoize welcome message to prevent infinite loops
  const welcomeMessage = useMemo(() => getWelcomeMessage(), [getWelcomeMessage]);

  // Load conversations from localStorage
  useEffect(() => {
    if (user) {
      const saved = localStorage.getItem(`jarvis_conversations_${user.id}`);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setConversations(parsed);
        } catch (e) {
          console.error("Failed to load conversations:", e);
        }
      }
    }
  }, [user]);

  // Save conversations to localStorage
  const saveConversations = useCallback((convs: Conversation[]) => {
    if (user) {
      localStorage.setItem(`jarvis_conversations_${user.id}`, JSON.stringify(convs));
    }
  }, [user]);

  // Save messages for current conversation
  const saveMessages = useCallback((convId: string, msgs: Message[]) => {
    if (user && convId) {
      localStorage.setItem(`jarvis_messages_${user.id}_${convId}`, JSON.stringify(msgs));
    }
  }, [user]);

  // Load messages for a conversation
  const loadMessages = useCallback((convId: string) => {
    if (user) {
      const saved = localStorage.getItem(`jarvis_messages_${user.id}_${convId}`);
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error("Failed to load messages:", e);
        }
      }
    }
    return [welcomeMessage];
  }, [user, welcomeMessage]);

  // Initialize or switch conversation
  useEffect(() => {
    if (currentConversationId) {
      const msgs = loadMessages(currentConversationId);
      setMessages(msgs);
    } else {
      setMessages([welcomeMessage]);
    }
  }, [currentConversationId, loadMessages, welcomeMessage]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && !isMinimized && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen, isMinimized]);

  // Resize handlers
  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startWidth: chatSize.width,
      startHeight: chatSize.height
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing || !resizeRef.current) return;
      
      const deltaX = resizeRef.current.startX - e.clientX;
      const deltaY = resizeRef.current.startY - e.clientY;
      
      setChatSize({
        width: Math.max(350, Math.min(700, resizeRef.current.startWidth + deltaX)),
        height: Math.max(400, Math.min(800, resizeRef.current.startHeight + deltaY))
      });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      resizeRef.current = null;
    };

    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  const streamChat = useCallback(async (userMessages: Message[]) => {
    // Always send userContext, even if null - guest mode will be used
    const contextToSend = userContext || { isLoggedIn: false, roles: [] };
    
    const resp = await fetch(CHAT_URL, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`
      },
      body: JSON.stringify({ 
        messages: userMessages.map(m => ({ role: m.role, content: m.content })),
        userContext: contextToSend
      }),
    });

    if (!resp.ok) {
      const errorData = await resp.json().catch(() => ({}));
      if (resp.status === 429) throw new Error("Rate limit exceeded. Please try again in a moment.");
      if (resp.status === 402) throw new Error("AI service payment required.");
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
              return [...prev, { role: "assistant", content: assistantContent, timestamp: new Date() }];
            });
          }
        } catch {
          textBuffer = line + "\n" + textBuffer;
          break;
        }
      }
    }

    return assistantContent;
  }, [userContext]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: "user", content: input.trim(), timestamp: new Date() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    // Create or update conversation
    let convId = currentConversationId;
    if (!convId) {
      convId = crypto.randomUUID();
      const newConv: Conversation = {
        id: convId,
        title: input.trim().substring(0, 50) + (input.length > 50 ? '...' : ''),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      const updatedConvs = [newConv, ...conversations];
      setConversations(updatedConvs);
      saveConversations(updatedConvs);
      setCurrentConversationId(convId);
    }

    try {
      await streamChat(newMessages.filter(m => m.content !== welcomeMessage.content));
      
      setMessages(prev => {
        saveMessages(convId!, prev);
        return prev;
      });
    } catch (error) {
      console.error("Chat error:", error);
      toast.error(error instanceof Error ? error.message : "Failed to get response");
      setMessages(prev => [
        ...prev,
        { role: "assistant", content: "Sorry, I encountered an error. Please try again.", timestamp: new Date() }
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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File size must be less than 5MB");
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        const preview = content.substring(0, 500);
        toast.success(`File "${file.name}" attached!`);
        setInput(prev => {
          const prefix = prev ? `${prev}\n\n` : '';
          return `${prefix}[Attached file: ${file.name}]\n---\n${preview}${content.length > 500 ? '\n...(truncated)' : ''}`;
        });
      };
      reader.onerror = () => {
        toast.error("Failed to read file");
      };
      
      const textTypes = ['.txt', '.csv', '.json', '.md', '.xml', '.html', '.css', '.js', '.ts'];
      const isTextFile = textTypes.some(ext => file.name.toLowerCase().endsWith(ext));
      
      if (isTextFile) {
        reader.readAsText(file);
      } else {
        toast.success(`File "${file.name}" attached!`);
        setInput(prev => prev ? `${prev} [Attached: ${file.name} (${(file.size / 1024).toFixed(1)}KB)]` : `[Attached: ${file.name} (${(file.size / 1024).toFixed(1)}KB)]`);
      }
    }
    e.target.value = '';
  };

  const startNewConversation = () => {
    setCurrentConversationId(null);
    setMessages([welcomeMessage]);
    setShowHistory(false);
  };

  const loadConversation = (conv: Conversation) => {
    setCurrentConversationId(conv.id);
    setShowHistory(false);
  };

  const deleteConversation = (convId: string) => {
    const updated = conversations.filter(c => c.id !== convId);
    setConversations(updated);
    saveConversations(updated);
    if (user) {
      localStorage.removeItem(`jarvis_messages_${user.id}_${convId}`);
    }
    if (currentConversationId === convId) {
      startNewConversation();
    }
    toast.success("Conversation deleted");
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
              <pre className="bg-muted p-3 rounded-lg my-3 overflow-x-auto text-xs border border-border">{children}</pre>
            ),
            blockquote: ({ children }) => (
              <blockquote className="border-l-4 border-amber-500 pl-4 italic my-3 bg-amber-500/5 py-2 rounded-r">{children}</blockquote>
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
              <div className="overflow-x-auto my-3 rounded-lg border border-border">
                <table className="min-w-full text-xs">{children}</table>
              </div>
            ),
            thead: ({ children }) => <thead className="bg-muted">{children}</thead>,
            th: ({ children }) => <th className="px-3 py-2 text-left font-semibold border-b border-border">{children}</th>,
            td: ({ children }) => <td className="px-3 py-2 border-b border-border/50">{children}</td>,
          }}
        >
          {cleanContent}
        </ReactMarkdown>
        
        {charts.map((chart, index) => (
          <ChartRenderer key={`chart-${index}`} chart={chart} />
        ))}
        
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
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 z-50 animate-fade-in group"
        size="icon"
      >
        <Bot className="h-6 w-6 group-hover:scale-110 transition-transform" />
        <span className="absolute -top-1 -right-1 h-4 w-4 bg-green-500 rounded-full border-2 border-background animate-pulse" />
      </Button>
    );
  }

  return (
    <Card 
      className={cn(
        "fixed bottom-6 right-6 z-50 shadow-2xl border-amber-500/20 transition-all duration-300 overflow-hidden",
        "bg-background/95 backdrop-blur-xl",
        isMinimized && "h-14"
      )}
      style={{ width: isMinimized ? 320 : chatSize.width, height: isMinimized ? 56 : chatSize.height }}
    >
      {/* Resize Handle */}
      {!isMinimized && (
        <div 
          className="absolute top-0 left-0 w-6 h-6 cursor-nw-resize z-10 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
          onMouseDown={handleResizeStart}
        >
          <GripVertical className="h-3 w-3 text-muted-foreground rotate-45" />
        </div>
      )}

      <CardHeader className="p-3 border-b bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-amber-500/10 flex flex-row items-center justify-between space-y-0">
        <div className="flex items-center gap-2">
          <div className="relative">
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-lg">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 bg-green-500 rounded-full border-2 border-background" />
          </div>
          <div>
            <h3 className="font-semibold text-sm flex items-center gap-1.5">
              Jarvis
              <span className="text-[10px] px-1.5 py-0.5 bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-600 dark:text-amber-400 rounded-full font-medium">Pro</span>
            </h3>
            <p className="text-[11px] text-muted-foreground">RR Academy Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 hover:bg-amber-500/10"
            onClick={() => setShowHistory(!showHistory)}
            title="Conversation History"
          >
            <History className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 hover:bg-amber-500/10"
            onClick={startNewConversation}
            title="New Chat"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 hover:bg-amber-500/10"
            onClick={() => setIsMinimized(!isMinimized)}
          >
            {isMinimized ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 hover:bg-red-500/10 hover:text-red-500"
            onClick={() => setIsOpen(false)}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardHeader>

      {!isMinimized && (
        <CardContent className="p-0 flex flex-col h-[calc(100%-56px)]">
          {/* History Panel */}
          {showHistory && (
            <div className="absolute inset-0 top-14 bg-background/98 backdrop-blur-xl z-20 flex flex-col animate-fade-in">
              <div className="p-3 border-b flex items-center justify-between">
                <h4 className="font-semibold text-sm">Conversation History</h4>
                <Button variant="ghost" size="sm" onClick={() => setShowHistory(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <ScrollArea className="flex-1 p-2">
                {conversations.length === 0 ? (
                  <p className="text-center text-muted-foreground text-sm py-8">No conversations yet</p>
                ) : (
                  <div className="space-y-1">
                    {conversations.map(conv => (
                      <div 
                        key={conv.id}
                        className={cn(
                          "p-2.5 rounded-lg cursor-pointer group flex items-center justify-between transition-colors",
                          currentConversationId === conv.id ? "bg-amber-500/10" : "hover:bg-muted"
                        )}
                        onClick={() => loadConversation(conv)}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{conv.title}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {new Date(conv.updated_at).toLocaleDateString()}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 opacity-0 group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-500"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteConversation(conv.id);
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          )}

          <ScrollArea className="flex-1 p-4" ref={scrollRef}>
            <div className="space-y-4">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={cn(
                    "flex animate-fade-in",
                    message.role === "user" ? "justify-end" : "justify-start"
                  )}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div
                    className={cn(
                      "max-w-[92%] rounded-2xl px-4 py-3 text-sm shadow-sm",
                      message.role === "user"
                        ? "bg-gradient-to-br from-amber-500 to-orange-500 text-white rounded-br-md"
                        : "bg-muted/80 backdrop-blur-sm rounded-bl-md"
                    )}
                  >
                    {renderMessage(message)}
                  </div>
                </div>
              ))}
              {isLoading && messages[messages.length - 1]?.role === "user" && (
                <div className="flex justify-start animate-fade-in">
                  <div className="bg-muted/80 rounded-2xl rounded-bl-md px-4 py-3 text-sm">
                    <div className="flex gap-1.5 items-center">
                      <span className="w-2 h-2 bg-amber-500 rounded-full animate-bounce" />
                      <span className="w-2 h-2 bg-amber-500 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
                      <span className="w-2 h-2 bg-amber-500 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                      <span className="text-xs text-muted-foreground ml-2">Analyzing...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="p-3 border-t bg-muted/30">
            <div className="flex gap-2 items-center">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
                accept=".pdf,.doc,.docx,.txt,.csv,.xlsx"
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0 hover:bg-amber-500/10"
                onClick={() => fileInputRef.current?.click()}
                title="Attach file"
              >
                <Paperclip className="h-4 w-4" />
              </Button>
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask anything..."
                disabled={isLoading}
                className="flex-1 bg-background/80 border-border/50 focus-visible:ring-amber-500/50"
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                size="icon"
                className="h-9 w-9 shrink-0 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-lg"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex gap-1.5 mt-2 flex-wrap">
              {userContext?.roles.includes('admin') ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-[11px] h-6 px-2 rounded-full border-border/50 hover:bg-amber-500/10 hover:border-amber-500/50"
                    onClick={() => setInput("Show me revenue trends")}
                  >
                    📈 Revenue
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-[11px] h-6 px-2 rounded-full border-border/50 hover:bg-amber-500/10 hover:border-amber-500/50"
                    onClick={() => setInput("Show pending orders")}
                  >
                    📦 Orders
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-[11px] h-6 px-2 rounded-full border-border/50 hover:bg-amber-500/10 hover:border-amber-500/50"
                    onClick={() => setInput("Export orders as CSV")}
                  >
                    📋 Export
                  </Button>
                </>
              ) : userContext?.roles.includes('student') ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-[11px] h-6 px-2 rounded-full border-border/50 hover:bg-amber-500/10 hover:border-amber-500/50"
                    onClick={() => setInput("Show my course progress")}
                  >
                    📚 Progress
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-[11px] h-6 px-2 rounded-full border-border/50 hover:bg-amber-500/10 hover:border-amber-500/50"
                    onClick={() => setInput("My quiz scores")}
                  >
                    ❓ Quizzes
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-[11px] h-6 px-2 rounded-full border-border/50 hover:bg-amber-500/10 hover:border-amber-500/50"
                    onClick={() => setInput("My certificates")}
                  >
                    🏆 Certificates
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-[11px] h-6 px-2 rounded-full border-border/50 hover:bg-amber-500/10 hover:border-amber-500/50"
                    onClick={() => setInput("What courses do you offer?")}
                  >
                    🎓 Courses
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-[11px] h-6 px-2 rounded-full border-border/50 hover:bg-amber-500/10 hover:border-amber-500/50"
                    onClick={() => setInput("Tell me about RR Academy")}
                  >
                    ℹ️ About
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-[11px] h-6 px-2 rounded-full border-border/50 hover:bg-amber-500/10 hover:border-amber-500/50"
                    onClick={() => setInput("How do I enroll?")}
                  >
                    ✨ Enroll
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
