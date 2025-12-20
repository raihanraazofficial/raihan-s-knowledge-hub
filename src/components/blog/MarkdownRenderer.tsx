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
import { Check, Copy, ChevronDown, ChevronUp, Download, FileText, Play, List } from 'lucide-react';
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

export function MarkdownRenderer({ content, className, showToc = true }: MarkdownRendererProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [copiedMath, setCopiedMath] = useState<string | null>(null);
  const [tocOpen, setTocOpen] = useState(true);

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

  // Process custom directives (::video, ::pdf, ::download)
  const processedContent = useMemo(() => {
    let processed = content;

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

    return processed;
  }, [content]);

  const scrollToHeading = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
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
            return <div className={className} {...props}>{children}</div>;
          },
          // Handle custom HTML comments for PDF and Download
          p({ children, ...props }) {
            const text = String(children);
            
            // PDF embed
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

            // Download button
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
