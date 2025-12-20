import { useState, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import { Check, Copy, ChevronDown, ChevronUp, Download, FileText, Play, List, Info, AlertTriangle, Lightbulb, AlertCircle, Volume2 } from 'lucide-react';
import 'katex/dist/katex.min.css';

interface MarkdownRendererProps {
  content: string;
  className?: string;
  showToc?: boolean;
}

interface TocItem {
  id: string;
  text: string;
  level: number;
}

// Font mapping for custom font syntax
const FONT_MAP: Record<string, string> = {
  'noto-sans-bengali': "'Noto Sans Bengali', sans-serif",
  'hind-siliguri': "'Hind Siliguri', sans-serif",
  'anek-bangla': "'Anek Bangla', sans-serif",
  'galada': "'Galada', cursive",
  'mina': "'Mina', sans-serif",
  'tiro-bangla': "'Tiro Bangla', serif",
  'noto-serif-bengali': "'Noto Serif Bengali', serif",
  'baloo-da-2': "'Baloo Da 2', cursive",
  'inter': "'Inter', sans-serif",
  'roboto': "'Roboto', sans-serif",
  'poppins': "'Poppins', sans-serif",
  'lora': "'Lora', serif",
  'merriweather': "'Merriweather', serif",
  'playfair': "'Playfair Display', serif",
  'source-code-pro': "'Source Code Pro', monospace",
  'fira-code': "'Fira Code', monospace",
  'dancing-script': "'Dancing Script', cursive",
  'pacifico': "'Pacifico', cursive",
  'oswald': "'Oswald', sans-serif",
  'montserrat': "'Montserrat', sans-serif",
};

// Callout icons and styles with distinct colors
const CALLOUT_CONFIG: Record<string, { icon: typeof Info; label: string; bgClass: string; borderClass: string; iconClass: string; textClass: string }> = {
  info: { 
    icon: Info, 
    label: 'তথ্য',
    bgClass: 'bg-sky-500/10 dark:bg-sky-500/20', 
    borderClass: 'border-sky-500', 
    iconClass: 'text-sky-600 dark:text-sky-400',
    textClass: 'text-sky-900 dark:text-sky-100'
  },
  warning: { 
    icon: AlertTriangle, 
    label: 'সতর্কতা',
    bgClass: 'bg-amber-500/10 dark:bg-amber-500/20', 
    borderClass: 'border-amber-500', 
    iconClass: 'text-amber-600 dark:text-amber-400',
    textClass: 'text-amber-900 dark:text-amber-100'
  },
  tip: { 
    icon: Lightbulb, 
    label: 'টিপস',
    bgClass: 'bg-emerald-500/10 dark:bg-emerald-500/20', 
    borderClass: 'border-emerald-500', 
    iconClass: 'text-emerald-600 dark:text-emerald-400',
    textClass: 'text-emerald-900 dark:text-emerald-100'
  },
  danger: { 
    icon: AlertCircle, 
    label: 'বিপদ',
    bgClass: 'bg-rose-500/10 dark:bg-rose-500/20', 
    borderClass: 'border-rose-500', 
    iconClass: 'text-rose-600 dark:text-rose-400',
    textClass: 'text-rose-900 dark:text-rose-100'
  },
};

export function MarkdownRenderer({ content, className, showToc = true }: MarkdownRendererProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [copiedMath, setCopiedMath] = useState<string | null>(null);
  const [tocOpen, setTocOpen] = useState(true);
  const [openSpoilers, setOpenSpoilers] = useState<Set<string>>(new Set());

  // Extract headings for TOC
  const tocItems = useMemo<TocItem[]>(() => {
    const headingRegex = /^(#{1,6})\s+(.+)$/gm;
    const items: TocItem[] = [];
    let match;
    while ((match = headingRegex.exec(content)) !== null) {
      const level = match[1].length;
      const text = match[2].trim();
      const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
      items.push({ id, text, level });
    }
    return items;
  }, [content]);

  const copyToClipboard = async (text: string, type: 'code' | 'math', id: string) => {
    await navigator.clipboard.writeText(text);
    if (type === 'code') {
      setCopiedCode(id);
      setTimeout(() => setCopiedCode(null), 2000);
    } else {
      setCopiedMath(id);
      setTimeout(() => setCopiedMath(null), 2000);
    }
  };

  const toggleSpoiler = (id: string) => {
    setOpenSpoilers(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Process custom directives
  const processedContent = useMemo(() => {
    let processed = content;
    let figureCounter = 0;

    // Font syntax: ::font[fontname]{text}
    processed = processed.replace(
      /::font\[([^\]]+)\]\{([^}]+)\}/g,
      (_, fontName, text) => {
        const fontFamily = FONT_MAP[fontName] || fontName;
        return `<span style="font-family: ${fontFamily}">${text}</span>`;
      }
    );

    // Highlight: ==text==
    processed = processed.replace(/==([^=]+)==/g, '<mark class="bg-yellow-200 dark:bg-yellow-800 px-1 rounded">$1</mark>');

    // Superscript: ^text^
    processed = processed.replace(/\^([^^]+)\^/g, '<sup>$1</sup>');

    // Subscript: ~text~ (but not ~~strikethrough~~)
    processed = processed.replace(/(?<!~)~([^~]+)~(?!~)/g, '<sub>$1</sub>');

    // Keyboard keys: <kbd>key</kbd>
    processed = processed.replace(/<kbd>([^<]+)<\/kbd>/g, '<kbd class="px-2 py-1 bg-muted border rounded text-xs font-mono">$1</kbd>');

    // Task lists: - [ ] and - [x]
    processed = processed.replace(/^- \[ \] (.+)$/gm, '<div class="task-item unchecked">☐ $1</div>');
    processed = processed.replace(/^- \[x\] (.+)$/gm, '<div class="task-item checked">☑ $1</div>');

    // Figure with caption: ::figure[URL]{caption="..." figure="..." alt="..."}
    processed = processed.replace(
      /::figure\[([^\]]+)\](?:\{([^}]*)\})?/g,
      (_, url, attrs) => {
        figureCounter++;
        const caption = attrs?.match(/caption="([^"]+)"/)?.[1] || '';
        const figure = attrs?.match(/figure="([^"]+)"/)?.[1] || `Figure ${figureCounter}`;
        const alt = attrs?.match(/alt="([^"]+)"/)?.[1] || caption;
        return `<!--FIGURE:${url}:${figure}:${caption}:${alt}-->`;
      }
    );

    // Video embed: ::video[URL]
    processed = processed.replace(
      /::video\[(https?:\/\/[^\]]+)\]/g,
      (_, url) => {
        const youtubeMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
        if (youtubeMatch) {
          return `<div class="video-embed"><iframe src="https://www.youtube.com/embed/${youtubeMatch[1]}" frameborder="0" allowfullscreen></iframe></div>`;
        }
        return `<div class="video-embed"><video src="${url}" controls></video></div>`;
      }
    );

    // Audio embed: ::audio[URL]{title="..."}
    processed = processed.replace(
      /::audio\[([^\]]+)\](?:\{title="([^"]+)"\})?/g,
      (_, url, title) => `<!--AUDIO:${url}:${title || 'Audio'}-->`
    );

    // PDF embed: ::pdf[URL]{title="name"}
    processed = processed.replace(
      /::pdf\[(https?:\/\/[^\]]+)\](?:\{title="([^"]+)"\})?/g,
      (_, url, title) => `<!--PDF:${url}:${title || 'Document'}-->`
    );

    // Download button: ::download[URL]{filename="name"}
    processed = processed.replace(
      /::download\[(https?:\/\/[^\]]+)\](?:\{filename="([^"]+)"\})?/g,
      (_, url, filename) => `<!--DOWNLOAD:${url}:${filename || 'file'}-->`
    );

    // Callouts: :::info, :::warning, :::tip, :::danger
    // Supports both single-line (:::info content :::) and multi-line formats
    // Use a special marker format that ReactMarkdown preserves: [CALLOUT:type:content]
    ['info', 'warning', 'tip', 'danger'].forEach(type => {
      // Multi-line format: :::type\ncontent\n::: (more flexible matching)
      const multiLineRegex = new RegExp(`:::${type}\\s*\\n([\\s\\S]*?)\\n:::`, 'gm');
      processed = processed.replace(multiLineRegex, (_, calloutText) => {
        const encodedContent = encodeURIComponent(calloutText.trim());
        return `\n\n[CALLOUT_${type.toUpperCase()}]${encodedContent}[/CALLOUT_${type.toUpperCase()}]\n\n`;
      });
      
      // Single-line format: :::type content ::: (inline)
      const singleLineRegex = new RegExp(`:::${type}\\s+([^\\n]+?)\\s*:::`, 'g');
      processed = processed.replace(singleLineRegex, (_, calloutText) => {
        const encodedContent = encodeURIComponent(calloutText.trim());
        return `\n\n[CALLOUT_${type.toUpperCase()}]${encodedContent}[/CALLOUT_${type.toUpperCase()}]\n\n`;
      });
    });

    // Spoiler: :::spoiler[title]...:::
    processed = processed.replace(
      /:::spoiler\[([^\]]+)\]\n([\s\S]*?)\n:::/g,
      (_, title, content) => `\n\n[SPOILER]${encodeURIComponent(title)}:${encodeURIComponent(content.trim())}[/SPOILER]\n\n`
    );

    return processed;
  }, [content]);

  const scrollToHeading = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Render custom elements from special markers
  const renderCustomElement = (text: string): React.ReactNode | null => {
    // Callouts with new marker format
    const calloutTypes = ['INFO', 'WARNING', 'TIP', 'DANGER'];
    for (const type of calloutTypes) {
      const calloutRegex = new RegExp(`\\[CALLOUT_${type}\\](.+?)\\[/CALLOUT_${type}\\]`);
      const calloutMatch = text.match(calloutRegex);
      if (calloutMatch) {
        const calloutContent = decodeURIComponent(calloutMatch[1]);
        const configType = type.toLowerCase() as keyof typeof CALLOUT_CONFIG;
        const config = CALLOUT_CONFIG[configType];
        const Icon = config.icon;
        return (
          <div className={cn(
            'my-6 p-4 rounded-xl border-l-4 shadow-sm',
            config.bgClass, 
            config.borderClass
          )}>
            <div className="flex items-start gap-3">
              <div className={cn('p-1.5 rounded-full', config.bgClass)}>
                <Icon className={cn('h-5 w-5 flex-shrink-0', config.iconClass)} />
              </div>
              <div className="flex-1 min-w-0">
                <p className={cn('font-bold text-sm uppercase tracking-wide mb-1', config.iconClass)}>
                  {config.label}
                </p>
                <p className={cn('text-sm leading-relaxed', config.textClass)}>
                  {calloutContent}
                </p>
              </div>
            </div>
          </div>
        );
      }
    }

    // Spoiler with new marker format
    const spoilerMatch = text.match(/\[SPOILER\](.+?):(.+?)\[\/SPOILER\]/);
    if (spoilerMatch) {
      const title = decodeURIComponent(spoilerMatch[1]);
      const content = decodeURIComponent(spoilerMatch[2]);
      const spoilerId = `spoiler-${title.replace(/\s+/g, '-')}`;
      const isOpen = openSpoilers.has(spoilerId);
      return (
        <Collapsible open={isOpen} onOpenChange={() => toggleSpoiler(spoilerId)} className="my-4">
          <Card>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-4 h-auto">
                <span className="font-medium">{title}</span>
                {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="pt-0 pb-4">
                <p className="text-sm">{content}</p>
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      );
    }

    // Audio
    const audioMatch = text.match(/<!--AUDIO:(.+?):(.+?)-->/);
    if (audioMatch) {
      const [, url, title] = audioMatch;
      return (
        <Card className="my-4">
          <CardContent className="p-4">
            <div className="flex items-center gap-3 mb-3">
              <Volume2 className="h-6 w-6 text-primary" />
              <span className="font-medium">{title}</span>
            </div>
            <audio controls className="w-full">
              <source src={url} />
              Your browser does not support the audio element.
            </audio>
          </CardContent>
        </Card>
      );
    }

    // PDF with embedded preview
    const pdfMatch = text.match(/<!--PDF:(.+?):(.+?)-->/);
    if (pdfMatch) {
      const [, url, title] = pdfMatch;
      return (
        <Card className="my-6 overflow-hidden">
          <div className="bg-gradient-to-r from-rose-500/10 to-rose-600/10 dark:from-rose-500/20 dark:to-rose-600/20 p-4 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-rose-500/20 rounded-lg">
                  <FileText className="h-6 w-6 text-rose-600 dark:text-rose-400" />
                </div>
                <div>
                  <p className="font-semibold text-rose-900 dark:text-rose-100">{title}</p>
                  <p className="text-xs text-rose-700/70 dark:text-rose-300/70">PDF ডকুমেন্ট</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="border-rose-300 text-rose-700 hover:bg-rose-50 dark:border-rose-700 dark:text-rose-300 dark:hover:bg-rose-900/30" asChild>
                  <a href={url} target="_blank" rel="noopener noreferrer">
                    <Play className="h-4 w-4 mr-1" /> খুলুন
                  </a>
                </Button>
                <Button size="sm" className="bg-rose-600 hover:bg-rose-700 text-white" asChild>
                  <a href={url} download={title.replace(/\s+/g, '-') + '.pdf'}>
                    <Download className="h-4 w-4 mr-1" /> ডাউনলোড
                  </a>
                </Button>
              </div>
            </div>
          </div>
          <CardContent className="p-0">
            <iframe 
              src={`${url}#toolbar=0&navpanes=0`}
              className="w-full h-[400px] border-0"
              title={title}
            />
          </CardContent>
        </Card>
      );
    }

    // Download button with enhanced styling
    const downloadMatch = text.match(/<!--DOWNLOAD:(.+?):(.+?)-->/);
    if (downloadMatch) {
      const [, url, filename] = downloadMatch;
      const ext = filename.split('.').pop()?.toUpperCase() || 'FILE';
      const isImage = ['JPG', 'JPEG', 'PNG', 'GIF', 'WEBP', 'SVG'].includes(ext);
      const isPdf = ext === 'PDF';
      const isDoc = ['DOC', 'DOCX', 'XLS', 'XLSX', 'PPT', 'PPTX'].includes(ext);
      const isZip = ['ZIP', 'RAR', '7Z', 'TAR', 'GZ'].includes(ext);
      
      const getBgColor = () => {
        if (isPdf) return 'from-rose-500/10 to-rose-600/10 dark:from-rose-500/20 dark:to-rose-600/20';
        if (isImage) return 'from-violet-500/10 to-violet-600/10 dark:from-violet-500/20 dark:to-violet-600/20';
        if (isDoc) return 'from-blue-500/10 to-blue-600/10 dark:from-blue-500/20 dark:to-blue-600/20';
        if (isZip) return 'from-amber-500/10 to-amber-600/10 dark:from-amber-500/20 dark:to-amber-600/20';
        return 'from-slate-500/10 to-slate-600/10 dark:from-slate-500/20 dark:to-slate-600/20';
      };
      
      const getIconColor = () => {
        if (isPdf) return 'text-rose-600 dark:text-rose-400';
        if (isImage) return 'text-violet-600 dark:text-violet-400';
        if (isDoc) return 'text-blue-600 dark:text-blue-400';
        if (isZip) return 'text-amber-600 dark:text-amber-400';
        return 'text-slate-600 dark:text-slate-400';
      };
      
      const getBtnColor = () => {
        if (isPdf) return 'bg-rose-600 hover:bg-rose-700';
        if (isImage) return 'bg-violet-600 hover:bg-violet-700';
        if (isDoc) return 'bg-blue-600 hover:bg-blue-700';
        if (isZip) return 'bg-amber-600 hover:bg-amber-700';
        return 'bg-slate-600 hover:bg-slate-700';
      };

      return (
        <Card className="my-6 overflow-hidden">
          <div className={cn('bg-gradient-to-r p-4', getBgColor())}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={cn('p-2 rounded-lg', getBgColor())}>
                  <Download className={cn('h-6 w-6', getIconColor())} />
                </div>
                <div>
                  <p className="font-semibold">{filename}</p>
                  <p className="text-xs text-muted-foreground">{ext} ফাইল</p>
                </div>
              </div>
              <Button size="sm" className={cn('text-white', getBtnColor())} asChild>
                <a href={url} download={filename}>
                  <Download className="h-4 w-4 mr-2" /> ডাউনলোড করুন
                </a>
              </Button>
            </div>
          </div>
        </Card>
      );
    }

    // Callout with enhanced styling
    const calloutMatch = text.match(/<!--CALLOUT:(info|warning|tip|danger):(.+?)-->/s);
    if (calloutMatch) {
      const [, type, calloutContent] = calloutMatch;
      const config = CALLOUT_CONFIG[type];
      const Icon = config.icon;
      return (
        <div className={cn(
          'my-6 p-4 rounded-xl border-l-4 shadow-sm',
          config.bgClass, 
          config.borderClass
        )}>
          <div className="flex items-start gap-3">
            <div className={cn('p-1.5 rounded-full', config.bgClass)}>
              <Icon className={cn('h-5 w-5 flex-shrink-0', config.iconClass)} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={cn('font-bold text-sm uppercase tracking-wide mb-1', config.iconClass)}>
                {config.label}
              </p>
              <p className={cn('text-sm leading-relaxed', config.textClass)}>
                {calloutContent}
              </p>
            </div>
          </div>
        </div>
      );
    }

    // Old spoiler format (legacy - keeping for backwards compatibility but renamed)
    const legacySpoilerMatch = text.match(/<!--SPOILER:(.+?):(.+?)-->/s);
    if (legacySpoilerMatch) {
      const [, title, content] = legacySpoilerMatch;
      const spoilerId = `spoiler-${title.replace(/\s+/g, '-')}`;
      const isOpen = openSpoilers.has(spoilerId);
      return (
        <Collapsible open={isOpen} onOpenChange={() => toggleSpoiler(spoilerId)} className="my-4">
          <Card>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-4 h-auto">
                <span className="font-medium">{title}</span>
                {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="pt-0 pb-4">
                <p className="text-sm">{content}</p>
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      );
    }

    return null;
  };

  return (
    <div className={cn('markdown-content', className)}>
      {/* Table of Contents */}
      {showToc && tocItems.length > 2 && (
        <Collapsible open={tocOpen} onOpenChange={setTocOpen} className="mb-6">
          <Card className="bg-muted/30">
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-4 h-auto">
                <div className="flex items-center gap-2">
                  <List className="h-4 w-4" />
                  <span className="font-semibold">Table of Contents</span>
                </div>
                {tocOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="pt-0 pb-4">
                <nav className="space-y-1">
                  {tocItems.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => scrollToHeading(item.id)}
                      className={cn(
                        'block text-left w-full text-sm hover:text-primary transition-colors',
                        'text-muted-foreground hover:underline',
                        item.level === 1 && 'font-semibold',
                        item.level === 2 && 'pl-4',
                        item.level === 3 && 'pl-8',
                        item.level === 4 && 'pl-12',
                        item.level === 5 && 'pl-16',
                        item.level === 6 && 'pl-20'
                      )}
                    >
                      {item.text}
                    </button>
                  ))}
                </nav>
              </CardContent>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      )}

      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          h1: ({ children, ...props }) => {
            const text = String(children);
            const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
            return <h1 id={id} className="scroll-mt-20" {...props}>{children}</h1>;
          },
          h2: ({ children, ...props }) => {
            const text = String(children);
            const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
            return <h2 id={id} className="scroll-mt-20" {...props}>{children}</h2>;
          },
          h3: ({ children, ...props }) => {
            const text = String(children);
            const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
            return <h3 id={id} className="scroll-mt-20" {...props}>{children}</h3>;
          },
          h4: ({ children, ...props }) => {
            const text = String(children);
            const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
            return <h4 id={id} className="scroll-mt-20" {...props}>{children}</h4>;
          },
          h5: ({ children, ...props }) => {
            const text = String(children);
            const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
            return <h5 id={id} className="scroll-mt-20" {...props}>{children}</h5>;
          },
          h6: ({ children, ...props }) => {
            const text = String(children);
            const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
            return <h6 id={id} className="scroll-mt-20" {...props}>{children}</h6>;
          },
          code({ node, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const codeString = String(children).replace(/\n$/, '');
            const codeId = `code-${Math.random().toString(36).substr(2, 9)}`;

            if (match) {
              return (
                <div className="relative group my-4">
                  <div className="absolute right-2 top-2 z-10">
                    <Button
                      size="sm"
                      variant="secondary"
                      className="h-7 px-2 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => copyToClipboard(codeString, 'code', codeId)}
                    >
                      {copiedCode === codeId ? (
                        <><Check className="h-3 w-3 mr-1" /> Copied</>
                      ) : (
                        <><Copy className="h-3 w-3 mr-1" /> Copy</>
                      )}
                    </Button>
                  </div>
                  <SyntaxHighlighter
                    style={oneDark}
                    language={match[1]}
                    PreTag="div"
                    className="rounded-lg !my-0"
                    {...props}
                  >
                    {codeString}
                  </SyntaxHighlighter>
                </div>
              );
            }

            return (
              <code className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono" {...props}>
                {children}
              </code>
            );
          },
          // Handle math with copy button
          span({ className, children, ...props }) {
            if (className?.includes('katex')) {
              const mathId = `math-${Math.random().toString(36).substr(2, 9)}`;
              return (
                <span className="relative group inline-block">
                  <span className={className} {...props}>{children}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-5 w-5 p-0 absolute -top-2 -right-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => copyToClipboard(String(children), 'math', mathId)}
                  >
                    {copiedMath === mathId ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  </Button>
                </span>
              );
            }
            return <span className={className} {...props}>{children}</span>;
          },
          // Custom video embed
          div({ className, children, ...props }) {
            if (className === 'video-embed') {
              return (
                <div className="my-6 aspect-video rounded-lg overflow-hidden bg-black" {...props}>
                  {children}
                </div>
              );
            }
            // Task items
            if (className === 'task-item unchecked') {
              return <div className="flex items-center gap-2 my-1 text-muted-foreground" {...props}>{children}</div>;
            }
            if (className === 'task-item checked') {
              return <div className="flex items-center gap-2 my-1 text-green-600 line-through" {...props}>{children}</div>;
            }
            return <div className={className} {...props}>{children}</div>;
          },
          // Handle custom HTML comments for special elements
          p({ children, ...props }) {
            const text = String(children);
            
            // Check for custom elements
            const customElement = renderCustomElement(text);
            if (customElement) return customElement;

            return <p {...props}>{children}</p>;
          },
          blockquote({ children, ...props }) {
            return (
              <blockquote className="border-l-4 border-primary pl-4 italic my-4 text-muted-foreground" {...props}>
                {children}
              </blockquote>
            );
          },
          hr: () => <hr className="my-8 border-t-2 border-muted" />,
          table({ children, ...props }) {
            return (
              <div className="overflow-x-auto my-4">
                <table className="w-full border-collapse border border-muted" {...props}>
                  {children}
                </table>
              </div>
            );
          },
          th({ children, ...props }) {
            return (
              <th className="border border-muted bg-muted/50 px-4 py-2 text-left font-semibold" {...props}>
                {children}
              </th>
            );
          },
          td({ children, ...props }) {
            return (
              <td className="border border-muted px-4 py-2" {...props}>
                {children}
              </td>
            );
          },
          a({ children, href, ...props }) {
            return (
              <a 
                href={href} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-primary hover:underline"
                {...props}
              >
                {children}
              </a>
            );
          },
          img({ src, alt, ...props }) {
            return (
              <img 
                src={src} 
                alt={alt} 
                className="max-w-full rounded-lg my-4" 
                loading="lazy"
                {...props}
              />
            );
          },
          ul({ children, ...props }) {
            return <ul className="list-disc pl-6 my-4 space-y-1" {...props}>{children}</ul>;
          },
          ol({ children, ...props }) {
            return <ol className="list-decimal pl-6 my-4 space-y-1" {...props}>{children}</ol>;
          },
        }}
      >
        {processedContent}
      </ReactMarkdown>
    </div>
  );
}