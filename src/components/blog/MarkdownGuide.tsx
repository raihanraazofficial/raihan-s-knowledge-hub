import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp, BookOpen, Copy, Check } from 'lucide-react';

export function MarkdownGuide() {
  const [isOpen, setIsOpen] = useState(false);
  const [copiedExample, setCopiedExample] = useState<string | null>(null);

  const copyExample = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedExample(id);
    setTimeout(() => setCopiedExample(null), 2000);
  };

  const examples = [
    {
      id: 'headings',
      title: 'Headings',
      description: 'Use # symbols for different heading levels',
      code: `# Heading 1
## Heading 2
### Heading 3
#### Heading 4
##### Heading 5
###### Heading 6`,
    },
    {
      id: 'formatting',
      title: 'Text Formatting',
      description: 'Bold, italic, underline, and strikethrough',
      code: `**Bold text**
*Italic text*
<u>Underlined text</u>
~~Strikethrough text~~`,
    },
    {
      id: 'lists',
      title: 'Lists',
      description: 'Bullet points and numbered lists',
      code: `- Bullet item 1
- Bullet item 2
  - Nested item
  
1. First item
2. Second item
3. Third item`,
    },
    {
      id: 'links-images',
      title: 'Links & Images',
      description: 'Add hyperlinks and embed images',
      code: `[Link text](https://example.com)

![Image description](https://example.com/image.jpg)`,
    },
    {
      id: 'code',
      title: 'Code Blocks',
      description: 'Inline code and syntax-highlighted code blocks',
      code: `Inline \`code\` example

\`\`\`javascript
function hello() {
  console.log("Hello World!");
}
\`\`\`

\`\`\`python
def greet(name):
    print(f"Hello, {name}!")
\`\`\``,
    },
    {
      id: 'math',
      title: 'Math Formulas (LaTeX)',
      description: 'Inline and block math equations',
      code: `Inline math: $E = mc^2$

Block math:
$$
\\sum_{i=1}^{n} x_i = \\frac{n(n+1)}{2}
$$

$$
\\int_{0}^{\\infty} e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}
$$`,
    },
    {
      id: 'quotes',
      title: 'Quotes & Blockquotes',
      description: 'Add quoted text',
      code: `> This is a blockquote.
> It can span multiple lines.

> Nested quotes:
>> This is nested.`,
    },
    {
      id: 'separator',
      title: 'Section Separator',
      description: 'Add horizontal lines between sections',
      code: `Content above

---

Content below`,
    },
    {
      id: 'tables',
      title: 'Tables',
      description: 'Create data tables',
      code: `| Name | Age | City |
|------|-----|------|
| John | 25  | NYC  |
| Jane | 30  | LA   |
| Bob  | 35  | SF   |`,
    },
    {
      id: 'video',
      title: 'Video Embed',
      description: 'Embed YouTube or other videos',
      code: `::video[https://www.youtube.com/watch?v=VIDEO_ID]

::video[https://example.com/video.mp4]`,
    },
    {
      id: 'pdf',
      title: 'PDF Embed',
      description: 'Embed PDF with view and download buttons',
      code: `::pdf[https://example.com/document.pdf]{title="My Document"}`,
    },
    {
      id: 'download',
      title: 'Download Button',
      description: 'Add download buttons for any file type',
      code: `::download[https://example.com/file.zip]{filename="project.zip"}

::download[https://example.com/app.apk]{filename="myapp.apk"}

::download[https://example.com/setup.exe]{filename="setup.exe"}`,
    },
  ];

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Markdown Writing Guide
              </div>
              {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
            </CardTitle>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              Use Markdown syntax to format your blog posts. Click on any example to copy it.
            </p>
            
            <div className="grid gap-4 md:grid-cols-2">
              {examples.map((example) => (
                <Card key={example.id} className="bg-muted/30">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold">{example.title}</h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2"
                        onClick={() => copyExample(example.code, example.id)}
                      >
                        {copiedExample === example.id ? (
                          <><Check className="h-3 w-3 mr-1" /> Copied</>
                        ) : (
                          <><Copy className="h-3 w-3 mr-1" /> Copy</>
                        )}
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{example.description}</p>
                    <pre className="bg-background p-3 rounded text-xs overflow-x-auto font-mono whitespace-pre-wrap">
                      {example.code}
                    </pre>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4 mt-6">
              <h4 className="font-semibold text-amber-600 dark:text-amber-400 mb-2">Pro Tips</h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• Use the toolbar buttons for quick formatting</li>
                <li>• Switch to Preview tab to see how your post will look</li>
                <li>• Table of Contents is auto-generated from your headings</li>
                <li>• Code blocks support 100+ programming languages</li>
                <li>• Math formulas use LaTeX syntax</li>
              </ul>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
