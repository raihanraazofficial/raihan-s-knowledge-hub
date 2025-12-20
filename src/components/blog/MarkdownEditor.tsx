import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Image as ImageIcon,
  Video,
  FileText,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  Minus,
  Table,
  FileDown,
  Calculator,
  Eye,
  Edit3,
} from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function MarkdownEditor({
  value,
  onChange,
  placeholder = 'Write your content in Markdown...',
  className,
}: MarkdownEditorProps) {
  const [activeTab, setActiveTab] = useState<string>('write');

  const insertText = useCallback((before: string, after: string = '', placeholder: string = '') => {
    const textarea = document.getElementById('markdown-textarea') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end) || placeholder;
    const newText = value.substring(0, start) + before + selectedText + after + value.substring(end);
    onChange(newText);

    // Set cursor position after insertion
    setTimeout(() => {
      textarea.focus();
      const newPos = start + before.length + selectedText.length;
      textarea.setSelectionRange(newPos, newPos);
    }, 0);
  }, [value, onChange]);

  const insertAtNewLine = useCallback((text: string) => {
    const textarea = document.getElementById('markdown-textarea') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const beforeCursor = value.substring(0, start);
    const needsNewLine = beforeCursor.length > 0 && !beforeCursor.endsWith('\n');
    const newText = beforeCursor + (needsNewLine ? '\n\n' : '') + text + value.substring(start);
    onChange(newText);

    setTimeout(() => {
      textarea.focus();
    }, 0);
  }, [value, onChange]);

  const toolbarButtons = [
    { icon: Heading1, label: 'H1', action: () => insertText('# ', '', 'Heading 1') },
    { icon: Heading2, label: 'H2', action: () => insertText('## ', '', 'Heading 2') },
    { icon: Heading3, label: 'H3', action: () => insertText('### ', '', 'Heading 3') },
    { icon: Heading4, label: 'H4', action: () => insertText('#### ', '', 'Heading 4') },
    { icon: Heading5, label: 'H5', action: () => insertText('##### ', '', 'Heading 5') },
    { icon: Heading6, label: 'H6', action: () => insertText('###### ', '', 'Heading 6') },
    { divider: true },
    { icon: Bold, label: 'Bold', action: () => insertText('**', '**', 'bold text') },
    { icon: Italic, label: 'Italic', action: () => insertText('*', '*', 'italic text') },
    { icon: Underline, label: 'Underline', action: () => insertText('<u>', '</u>', 'underlined text') },
    { icon: Strikethrough, label: 'Strikethrough', action: () => insertText('~~', '~~', 'strikethrough') },
    { divider: true },
    { icon: Code, label: 'Inline Code', action: () => insertText('`', '`', 'code') },
    { icon: Code, label: 'Code Block', action: () => insertAtNewLine('```javascript\n// Your code here\n```') },
    { icon: Calculator, label: 'Math', action: () => insertText('$', '$', 'E = mc^2') },
    { icon: Calculator, label: 'Math Block', action: () => insertAtNewLine('$$\n\\sum_{i=1}^{n} x_i\n$$') },
    { divider: true },
    { icon: List, label: 'Bullet List', action: () => insertAtNewLine('- Item 1\n- Item 2\n- Item 3') },
    { icon: ListOrdered, label: 'Numbered List', action: () => insertAtNewLine('1. First\n2. Second\n3. Third') },
    { icon: Quote, label: 'Quote', action: () => insertText('> ', '', 'Quote text') },
    { divider: true },
    { icon: LinkIcon, label: 'Link', action: () => insertText('[', '](https://example.com)', 'link text') },
    { icon: ImageIcon, label: 'Image', action: () => insertAtNewLine('![Alt text](https://example.com/image.jpg)') },
    { icon: Video, label: 'Video', action: () => insertAtNewLine('::video[https://www.youtube.com/watch?v=VIDEO_ID]') },
    { icon: FileText, label: 'PDF', action: () => insertAtNewLine('::pdf[https://example.com/document.pdf]{title="Document Name"}') },
    { icon: FileDown, label: 'Download', action: () => insertAtNewLine('::download[https://example.com/file.zip]{filename="file.zip"}') },
    { divider: true },
    { icon: Minus, label: 'Separator', action: () => insertAtNewLine('\n---\n') },
    { icon: Table, label: 'Table', action: () => insertAtNewLine('| Header 1 | Header 2 | Header 3 |\n|----------|----------|----------|\n| Cell 1   | Cell 2   | Cell 3   |') },
  ];

  return (
    <div className={cn('border rounded-lg overflow-hidden bg-background', className)}>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="border-b bg-muted/50 p-2">
          <div className="flex items-center justify-between mb-2">
            <TabsList className="h-8">
              <TabsTrigger value="write" className="text-xs px-3 h-7">
                <Edit3 className="h-3 w-3 mr-1" />
                Write
              </TabsTrigger>
              <TabsTrigger value="preview" className="text-xs px-3 h-7">
                <Eye className="h-3 w-3 mr-1" />
                Preview
              </TabsTrigger>
            </TabsList>
          </div>

          {activeTab === 'write' && (
            <div className="flex flex-wrap gap-0.5">
              {toolbarButtons.map((btn, idx) => (
                btn.divider ? (
                  <div key={idx} className="w-px h-6 bg-border mx-1 self-center" />
                ) : (
                  <Button
                    key={idx}
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={btn.action}
                    className="h-7 w-7 p-0"
                    title={btn.label}
                  >
                    <btn.icon className="h-3.5 w-3.5" />
                  </Button>
                )
              ))}
            </div>
          )}
        </div>

        <TabsContent value="write" className="m-0">
          <Textarea
            id="markdown-textarea"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="min-h-[500px] border-0 rounded-none resize-none focus-visible:ring-0 font-mono text-sm"
          />
        </TabsContent>

        <TabsContent value="preview" className="m-0">
          <div className="min-h-[500px] p-4 prose prose-sm dark:prose-invert max-w-none overflow-auto">
            {value ? (
              <MarkdownRenderer content={value} />
            ) : (
              <p className="text-muted-foreground italic">Nothing to preview yet...</p>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
