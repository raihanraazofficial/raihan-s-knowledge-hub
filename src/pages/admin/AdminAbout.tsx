import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Save, Loader2, Eye, RotateCcw } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { RichTextEditor } from '@/components/admin/RichTextEditor';

const DEFAULT_ABOUT_CONTENT = `
<h2>Raihan Raaz</h2>
<p>I am <strong>Raihan Raaz</strong>, a researcher in Electrical and Electronic Engineering with a strong focus on <strong>power systems</strong>, <strong>artificial intelligence</strong>, and <strong>machine learning</strong>. I am currently working as a Research Assistant at <strong>BRAC University</strong> where my research concentrates on power system analysis, renewable energy integration, and data-driven optimization techniques.</p>

<p>My academic background includes a <strong>Master of Science</strong> and <strong>Bachelor of Science</strong> in Electrical and Electronic Engineering from <strong>American International University-Bangladesh (AIUB)</strong>, where I achieved <strong>Summa Cum Laude (Gold Medal) with Highest Distinction</strong>. My research interests lie at the intersection of modern power systems, advanced simulation tools, and intelligent algorithms, with particular emphasis on AI and ML-based applications in power system operation, planning, and security.</p>

<p>I have hands-on experience with industry-standard tools such as <strong>DIgSILENT PowerFactory</strong>, <strong>PSCAD</strong>, <strong>ETAP</strong>, <strong>MATLAB</strong>, and Python-based machine learning frameworks. Alongside research, I am actively involved in teaching and training, where I instruct advanced power system analysis using professional simulation environments.</p>

<h2>Professional Experience</h2>

<h3>Research Assistant — BRAC University (July 2025 - Present)</h3>
<p>Conducting research on power systems and renewable energy integration. Working with advanced simulation tools and data analysis. Collaborating with faculty on research publications and projects.</p>

<h3>Instructor — 8-Weeks Skill Development Program (2025 - Present)</h3>
<p>Teaching Advanced Power System Analysis using DIgSILENT PowerFactory. Developing course materials and hands-on exercises. Empowering students with industry-standard simulation tools.</p>

<h3>Research Associate — Institute of Water Modelling (IWM) (April 2025 - July 2025)</h3>
<p>TARERAP Project under SREDA financed by World Bank. Technical Assistance for Renewable Energy Resource Assessment and Power Sector Planning in Bangladesh.</p>

<h3>Research Assistant — AIUB (July 2024 - January 2025)</h3>
<p>Research under Dr. Shameem Ahmad (now Associate Professor at BRAC University). Focus on AI/ML applications in power systems optimization.</p>

<h3>Engineer Intern — DESCO (May 2023 - June 2023)</h3>
<p>Practical experience in power distribution systems, grid operations, and electrical engineering applications.</p>

<h2>Awards & Achievements</h2>
<ul>
  <li><strong>Dean's List Honors</strong> — AIUB: For Academic Excellence in EEE program</li>
  <li><strong>Dean's Award — Best Capstone Project</strong> — AIUB: Deep Learning Based ATM-Booth Security System</li>
  <li><strong>Summa-Cum Laude (Gold Medalist)</strong> — AIUB: Highest Distinction for High CGPA</li>
</ul>

<h2>Research Interests</h2>
<ul>
  <li>Power System Analysis & Optimization</li>
  <li>Deep Learning & Neural Networks</li>
  <li>Smart Grid Technologies</li>
  <li>Renewable Energy Integration</li>
  <li>Machine Learning for Energy Forecasting</li>
  <li>ATM Security Systems</li>
</ul>

<h2>Skills & Expertise</h2>
<p><strong>Power System Tools:</strong> DIgSILENT PowerFactory, PSCAD, ETAP, Simulink, PSpice</p>
<p><strong>Programming & AI/ML:</strong> Python, TensorFlow, PyTorch, MATLAB, Scikit-learn, Keras</p>
<p><strong>Networking:</strong> CCNA (Routing & Switching, Network Security, TCP/IP)</p>
<p><strong>Other:</strong> PLC Programming, SCADA, Research Writing, LaTeX, Git, Data Analysis</p>

<h2>Contact</h2>
<p>📧 <a href="mailto:uddin.raihan@bracu.ac.bd">uddin.raihan@bracu.ac.bd</a></p>
<p>📱 <a href="https://wa.me/8801970736970">+880 1970-736970</a></p>
<p>🔗 <a href="https://www.linkedin.com/in/raihanraazofficial/">LinkedIn</a> | <a href="https://github.com/raihanraazofficial">GitHub</a> | <a href="https://scholar.google.com/citations?user=SG5fTiYAAAAJ&hl=en">Google Scholar</a></p>
`.trim();

export default function AdminAbout() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');

  const { data: page, isLoading } = useQuery({
    queryKey: ['admin-page-about'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pages')
        .select('*')
        .eq('slug', 'about')
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (page) {
      setTitle(page.title || '');
      setContent(page.content || '');
      setMetaTitle(page.meta_title || '');
      setMetaDescription(page.meta_description || '');
    } else if (!isLoading) {
      // Pre-fill with default content if no database record exists
      setTitle('About Me');
      setContent(DEFAULT_ABOUT_CONTENT);
      setMetaTitle('About - Raihan Raaz | AI/ML Researcher');
      setMetaDescription('Raihan Raaz - AI/ML Researcher, Research Assistant at BRAC University, specializing in Power Systems, Smart Grid, and Deep Learning applications.');
    }
  }, [page, isLoading]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const pageData = {
        title,
        content,
        meta_title: metaTitle,
        meta_description: metaDescription,
        slug: 'about',
        status: 'published',
      };

      if (page) {
        const { error } = await supabase
          .from('pages')
          .update(pageData)
          .eq('id', page.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('pages').insert([pageData]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-page-about'] });
      toast({ title: 'About page saved successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const handleResetToDefault = () => {
    setTitle('About Me');
    setContent(DEFAULT_ABOUT_CONTENT);
    setMetaTitle('About - Raihan Raaz | AI/ML Researcher');
    setMetaDescription('Raihan Raaz - AI/ML Researcher, Research Assistant at BRAC University, specializing in Power Systems, Smart Grid, and Deep Learning applications.');
    toast({ title: 'Reset to default content', description: 'Click Save to apply changes.' });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold">About Page</h2>
          <p className="text-muted-foreground">
            {page ? 'Edit your about page content' : '⚠️ Not saved yet — click Save to publish'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleResetToDefault}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset Default
          </Button>
          <Button variant="outline" asChild>
            <a href="/about" target="_blank" rel="noopener noreferrer">
              <Eye className="h-4 w-4 mr-2" />
              Preview
            </a>
          </Button>
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
            {saveMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Changes
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Content</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Page Title</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="About Me"
                />
              </div>

              <div className="space-y-2">
                <Label>Page Content</Label>
                <RichTextEditor
                  value={content}
                  onChange={setContent}
                  placeholder="Write your about page content here..."
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>SEO Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Meta Title</Label>
                <Input
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="About - Your Name"
                />
                <p className="text-xs text-muted-foreground">{metaTitle.length}/60 characters</p>
              </div>

              <div className="space-y-2">
                <Label>Meta Description</Label>
                <Textarea
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Brief description for search engines..."
                  rows={3}
                />
                <p className="text-xs text-muted-foreground">{metaDescription.length}/160 characters</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tips</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li>• Use headings to structure your content</li>
                <li>• Add images via the image button in toolbar</li>
                <li>• Use bold/italic for emphasis</li>
                <li>• Add links to your social profiles</li>
                <li>• Click <strong>Save</strong> to publish to /about</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
