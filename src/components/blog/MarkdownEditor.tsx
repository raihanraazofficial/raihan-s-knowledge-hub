import { useState, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  Type,
  Highlighter,
  Info,
  AlertTriangle,
  Lightbulb,
  AlertCircle,
  ChevronDown,
  ImagePlus,
  Volume2,
  CheckSquare,
  Superscript,
  Subscript,
  Smile,
} from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { MarkdownRenderer } from './MarkdownRenderer';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

// Common emojis for quick access
const COMMON_EMOJIS = [
  '😀', '😂', '🤣', '😊', '😍', '🥰', '😎', '🤔', '😢', '😭',
  '😡', '🥳', '🎉', '👍', '👎', '👏', '🙏', '💪', '🔥', '⭐',
  '❤️', '💯', '✅', '❌', '⚡', '💡', '📚', '💻', '🎯', '🚀',
  '📝', '📌', '🔗', '📧', '☎️', '🏆', '🎓', '🔬', '🌍', '⚙️',
  '🌟', '💎', '🎨', '📸', '🎵', '🎬', '📱', '🖥️', '⌨️', '🔒',
];

// Font definitions
const FONTS = {
  bengali: [
    { value: 'noto-sans-bengali', label: 'Noto Sans Bengali', family: "'Noto Sans Bengali', sans-serif" },
    { value: 'hind-siliguri', label: 'Hind Siliguri', family: "'Hind Siliguri', sans-serif" },
    { value: 'anek-bangla', label: 'Anek Bangla', family: "'Anek Bangla', sans-serif" },
    { value: 'galada', label: 'Galada (স্টাইলিশ)', family: "'Galada', cursive" },
    { value: 'mina', label: 'Mina', family: "'Mina', sans-serif" },
    { value: 'tiro-bangla', label: 'Tiro Bangla', family: "'Tiro Bangla', serif" },
    { value: 'noto-serif-bengali', label: 'Noto Serif Bengali', family: "'Noto Serif Bengali', serif" },
    { value: 'baloo-da-2', label: 'Baloo Da 2', family: "'Baloo Da 2', cursive" },
  ],
  english: [
    { value: 'inter', label: 'Inter', family: "'Inter', sans-serif" },
    { value: 'roboto', label: 'Roboto', family: "'Roboto', sans-serif" },
    { value: 'poppins', label: 'Poppins', family: "'Poppins', sans-serif" },
    { value: 'lora', label: 'Lora', family: "'Lora', serif" },
    { value: 'merriweather', label: 'Merriweather', family: "'Merriweather', serif" },
    { value: 'playfair', label: 'Playfair Display', family: "'Playfair Display', serif" },
    { value: 'source-code-pro', label: 'Source Code Pro', family: "'Source Code Pro', monospace" },
    { value: 'fira-code', label: 'Fira Code', family: "'Fira Code', monospace" },
    { value: 'dancing-script', label: 'Dancing Script', family: "'Dancing Script', cursive" },
    { value: 'pacifico', label: 'Pacifico', family: "'Pacifico', cursive" },
    { value: 'oswald', label: 'Oswald', family: "'Oswald', sans-serif" },
    { value: 'montserrat', label: 'Montserrat', family: "'Montserrat', sans-serif" },
  ],
};

export function MarkdownEditor({
  value,
  onChange,
  placeholder = 'Write your content in Markdown...',
  className,
}: MarkdownEditorProps) {
  const [activeTab, setActiveTab] = useState<string>('write');

  // Word and character count
  const stats = useMemo(() => {
    const text = value.replace(/[#*`~_\[\]()>-]/g, '').trim();
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const chars = value.length;
    const readingTime = Math.max(1, Math.ceil(words / 200));
    return { words, chars, readingTime };
  }, [value]);

  const insertText = useCallback((before: string, after: string = '', placeholder: string = '') => {
    const textarea = document.getElementById('markdown-textarea') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end) || placeholder;
    const newText = value.substring(0, start) + before + selectedText + after + value.substring(end);
    onChange(newText);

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

  const insertFont = useCallback((fontValue: string) => {
    const allFonts = [...FONTS.bengali, ...FONTS.english];
    const font = allFonts.find(f => f.value === fontValue);
    if (!font) return;
    insertText(`::font[${fontValue}]{`, '}', 'Your text here');
  }, [insertText]);

  const insertEmoji = useCallback((emoji: string) => {
    const textarea = document.getElementById('markdown-textarea') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const newText = value.substring(0, start) + emoji + value.substring(start);
    onChange(newText);

    setTimeout(() => {
      textarea.focus();
      const newPos = start + emoji.length;
      textarea.setSelectionRange(newPos, newPos);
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
    { icon: Highlighter, label: 'Highlight', action: () => insertText('==', '==', 'highlighted text') },
    { icon: Superscript, label: 'Superscript', action: () => insertText('^', '^', 'superscript') },
    { icon: Subscript, label: 'Subscript', action: () => insertText('~', '~', 'subscript') },
    { divider: true },
    { icon: Code, label: 'Inline Code', action: () => insertText('`', '`', 'code') },
    { icon: Code, label: 'Code Block', action: () => insertAtNewLine('```javascript\n// Your code here\n```') },
    { icon: Calculator, label: 'Math', action: () => insertText('$', '$', 'E = mc^2') },
    { icon: Calculator, label: 'Math Block', action: () => insertAtNewLine('$$\n\\sum_{i=1}^{n} x_i\n$$') },
    { divider: true },
    { icon: List, label: 'Bullet List', action: () => insertAtNewLine('- Item 1\n- Item 2\n- Item 3') },
    { icon: ListOrdered, label: 'Numbered List', action: () => insertAtNewLine('1. First\n2. Second\n3. Third') },
    { icon: CheckSquare, label: 'Task List', action: () => insertAtNewLine('- [ ] Task 1\n- [ ] Task 2\n- [x] Completed task') },
    { icon: Quote, label: 'Quote', action: () => insertText('> ', '', 'Quote text') },
    { divider: true },
    { icon: LinkIcon, label: 'Link', action: () => insertText('[', '](https://example.com)', 'link text') },
    { icon: ImageIcon, label: 'Image', action: () => insertAtNewLine('![Alt text](https://example.com/image.jpg)') },
    { icon: ImagePlus, label: 'Figure with Caption', action: () => insertAtNewLine('::figure[https://example.com/image.jpg]{caption="Image caption" figure="Figure 1" alt="Description"}') },
    { icon: Video, label: 'Video', action: () => insertAtNewLine('::video[https://www.youtube.com/watch?v=VIDEO_ID]') },
    { icon: Volume2, label: 'Audio', action: () => insertAtNewLine('::audio[https://example.com/audio.mp3]{title="Audio Title"}') },
    { icon: FileText, label: 'PDF', action: () => insertAtNewLine('::pdf[https://example.com/document.pdf]{title="Document Name"}') },
    { icon: FileDown, label: 'Download', action: () => insertAtNewLine('::download[https://example.com/file.zip]{filename="file.zip"}') },
    { divider: true },
    { icon: Info, label: 'Info Callout', action: () => insertAtNewLine(':::info\nImportant information here\n:::') },
    { icon: AlertTriangle, label: 'Warning Callout', action: () => insertAtNewLine(':::warning\nWarning message here\n:::') },
    { icon: Lightbulb, label: 'Tip Callout', action: () => insertAtNewLine(':::tip\nHelpful tip here\n:::') },
    { icon: AlertCircle, label: 'Danger Callout', action: () => insertAtNewLine(':::danger\nCritical warning here\n:::') },
    { icon: ChevronDown, label: 'Spoiler', action: () => insertAtNewLine(':::spoiler[Click to reveal]\nHidden content here\n:::') },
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
            
            {/* Stats display */}
            <div className="hidden sm:flex items-center gap-3 text-xs text-muted-foreground">
              <span>{stats.words} words</span>
              <span>{stats.chars} chars</span>
              <span>~{stats.readingTime} min read</span>
            </div>
          </div>

          {activeTab === 'write' && (
            <div className="space-y-2">
              {/* Font Selector Row */}
              <div className="flex items-center gap-2 flex-wrap">
                <Type className="h-4 w-4 text-muted-foreground" />
                <Select onValueChange={insertFont}>
                  <SelectTrigger className="w-[160px] h-7 text-xs">
                    <SelectValue placeholder="বাংলা Font" />
                  </SelectTrigger>
                  <SelectContent>
                    {FONTS.bengali.map(font => (
                      <SelectItem key={font.value} value={font.value} style={{ fontFamily: font.family }}>
                        {font.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select onValueChange={insertFont}>
                  <SelectTrigger className="w-[160px] h-7 text-xs">
                    <SelectValue placeholder="English Font" />
                  </SelectTrigger>
                  <SelectContent>
                    {FONTS.english.map(font => (
                      <SelectItem key={font.value} value={font.value} style={{ fontFamily: font.family }}>
                        {font.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Toolbar Buttons */}
              <div className="flex flex-wrap gap-0.5 items-center">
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
                
                {/* Emoji Picker */}
                <div className="w-px h-6 bg-border mx-1 self-center" />
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      title="Insert Emoji"
                    >
                      <Smile className="h-3.5 w-3.5" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-72 p-2" align="end">
                    <div className="grid grid-cols-10 gap-1">
                      {COMMON_EMOJIS.map((emoji, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => insertEmoji(emoji)}
                          className="h-7 w-7 text-lg hover:bg-muted rounded flex items-center justify-center transition-colors"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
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