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

// Callout icons and styles
const CALLOUT_CONFIG: Record<string, { icon: typeof Info; bgClass: string; borderClass: string; iconClass: string }> = {
  info: { icon: Info, bgClass: 'bg-blue-500/10', borderClass: 'border-blue-500/50', iconClass: 'text-blue-500' },
  warning: { icon: AlertTriangle, bgClass: 'bg-amber-500/10', borderClass: 'border-amber-500/50', iconClass: 'text-amber-500' },
  tip: { icon: Lightbulb, bgClass: 'bg-green-500/10', borderClass: 'border-green-500/50', iconClass: 'text-green-500' },
  danger: { icon: AlertCircle, bgClass: 'bg-red-500/10', borderClass: 'border-red-500/50', iconClass: 'text-red-500' },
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

    // Callouts: :::info, :::warning, :::tip, :::danger (handle various line endings)
    ['info', 'warning', 'tip', 'danger'].forEach(type => {
      // Match callouts with flexible line endings and content
      const regex = new RegExp(`:::${type}[\\r\\n]+([\\s\\S]*?)[\\r\\n]+:::`, 'g');
      processed = processed.replace(regex, (_, content) => `<!--CALLOUT:${type}:${content.trim()}-->`);
    });

    // Spoiler: :::spoiler[title]...:::
    processed = processed.replace(
      /:::spoiler\[([^\]]+)\]\n([\s\S]*?)\n:::/g,
      (_, title, content) => `<!--SPOILER:${title}:${content.trim()}-->`
    );

    return processed;
  }, [content]);

  const scrollToHeading = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Render custom elements from comments
  const renderCustomElement = (text: string): React.ReactNode | null => {
    // Figure
    const figureMatch = text.match(/<!--FIGURE:(.+?):(.+?):(.+?):(.+?)-->/);
    if (figureMatch) {
      const [, url, figure, caption, alt] = figureMatch;
      return (
        <figure className="my-6 text-center">
          <img 
            src={url} 
            alt={alt} 
            className="max-w-full mx-auto rounded-lg shadow-lg cursor-zoom-in hover:scale-[1.02] transition-transform" 
            loading="lazy"
          />
          <figcaption className="mt-3 text-sm text-muted-foreground">
            <span className="font-semibold">{figure}:</span> {caption}
          </figcaption>
        </figure>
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

    // PDF
    const pdfMatch = text.match(/<!--PDF:(.+?):(.+?)-->/);
    if (pdfMatch) {
      const [, url, title] = pdfMatch;
      return (
        <Card className="my-4">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="h-8 w-8 text-red-500" />
              <div>
                <p className="font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">PDF Document</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" asChild>
                <a href={url} target="_blank" rel="noopener noreferrer">
                  <Play className="h-4 w-4 mr-1" /> View
                </a>
              </Button>
              <Button size="sm" asChild>
                <a href={url} download>
                  <Download className="h-4 w-4 mr-1" /> Download
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      );
    }

    // Download
    const downloadMatch = text.match(/<!--DOWNLOAD:(.+?):(.+?)-->/);
    if (downloadMatch) {
      const [, url, filename] = downloadMatch;
      const ext = filename.split('.').pop()?.toUpperCase() || 'FILE';
      return (
        <Card className="my-4">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Download className="h-8 w-8 text-blue-500" />
              <div>
                <p className="font-medium">{filename}</p>
                <p className="text-sm text-muted-foreground">{ext} File</p>
              </div>
            </div>
            <Button size="sm" asChild>
              <a href={url} download={filename}>
                <Download className="h-4 w-4 mr-1" /> Download
              </a>
            </Button>
          </CardContent>
        </Card>
      );
    }

    // Callout
    const calloutMatch = text.match(/<!--CALLOUT:(info|warning|tip|danger):(.+?)-->/s);
    if (calloutMatch) {
      const [, type, content] = calloutMatch;
      const config = CALLOUT_CONFIG[type];
      const Icon = config.icon;
      return (
        <div className={cn('my-4 p-4 rounded-lg border-l-4', config.bgClass, config.borderClass)}>
          <div className="flex items-start gap-3">
            <Icon className={cn('h-5 w-5 mt-0.5 flex-shrink-0', config.iconClass)} />
            <div className="flex-1">
              <p className="font-semibold capitalize mb-1">{type}</p>
              <p className="text-sm">{content}</p>
            </div>
          </div>
        </div>
      );
    }

    // Spoiler
    const spoilerMatch = text.match(/<!--SPOILER:(.+?):(.+?)-->/s);
    if (spoilerMatch) {
      const [, title, content] = spoilerMatch;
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