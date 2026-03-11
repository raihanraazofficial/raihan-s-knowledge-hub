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

const DEFAULT_CV_CONTENT = `
<h2>Education</h2>

<h3>Master of Science (M.Sc.) in Electrical and Electronic Engineering</h3>
<p><strong>American International University-Bangladesh (AIUB)</strong> | Sep 2023 - Jun 2025 | CGPA: 3.97/4.00</p>
<p>Specialized in Power Systems and AI/ML applications in electrical engineering.</p>

<h3>Bachelor of Science (B.Sc.) in Electrical and Electronic Engineering</h3>
<p><strong>American International University-Bangladesh (AIUB)</strong> | Sep 2019 - May 2023 | CGPA: 3.98/4.00</p>
<p>Graduated Summa Cum Laude (Gold Medal) with Highest Distinction. Dean's List Honors for Academic Excellence. Best Capstone Project Award for Deep Learning Based ATM-Booth Security System.</p>

<h3>Higher Secondary Certificate (HSC) - Science</h3>
<p><strong>Milestone College</strong> | Jun 2016 - Apr 2018 | GPA: 4.75/5.00</p>

<h3>Secondary School Certificate (SSC) - Science</h3>
<p><strong>Sonagazi Md. Saber Model Pilot High School</strong> | Jan 2011 - Mar 2016 | GPA: 5.00/5.00</p>

<hr>

<h2>Professional Experience</h2>

<h3>Research Assistant — BRAC University (July 2025 - Present)</h3>
<ul>
  <li>Conducting research on power systems and renewable energy integration</li>
  <li>Working with advanced simulation tools for power system analysis</li>
  <li>Collaborating with faculty on research publications and projects</li>
</ul>

<h3>Instructor — 8-Weeks Skill Development Program in Advanced Power System Analysis using DIgSILENT PowerFactory (2025 - Present)</h3>
<ul>
  <li>Teaching Advanced Power System Analysis using DIgSILENT PowerFactory</li>
  <li>Developing course materials and hands-on exercises</li>
  <li>Empowering students with industry-standard simulation tools</li>
</ul>

<h3>Research Associate — Institute of Water Modelling (IWM) (April 2025 - July 2025)</h3>
<ul>
  <li>TARERAP Project under SREDA financed by World Bank</li>
  <li>Technical Assistance for Renewable Energy Resource Assessment</li>
  <li>Power Sector Planning in Bangladesh - data analysis and modeling</li>
</ul>

<h3>Research Assistant — AIUB (July 2024 - January 2025)</h3>
<ul>
  <li>Research under Dr. Shameem Ahmad (now Associate Professor at BRAC University)</li>
  <li>AI/ML applications in power systems optimization</li>
  <li>Published research papers on deep learning applications</li>
</ul>

<h3>Engineer Intern — Dhaka Electric Supply Company (DESCO) (May 2023 - June 2023)</h3>
<ul>
  <li>Practical experience in power distribution systems</li>
  <li>Grid operations and maintenance procedures</li>
  <li>Electrical engineering applications in real-world scenarios</li>
</ul>

<hr>

<h2>Teaching Experience</h2>

<h3>Instructor — 8-Weeks Skill Development Program</h3>
<p><strong>Tool:</strong> DIgSILENT PowerFactory</p>
<p>Teaching advanced power system analysis techniques using industry-standard simulation software.</p>

<hr>

<h2>Skills</h2>

<p><strong>Power System Tools (95%):</strong> DIgSILENT PowerFactory, PSCAD, ETAP, Simulink, PSpice</p>
<p><strong>Programming & AI/ML (90%):</strong> Python, TensorFlow, PyTorch, MATLAB, Scikit-learn, Keras</p>
<p><strong>Networking - CCNA (85%):</strong> Routing & Switching, Network Security, TCP/IP, Cisco IOS</p>
<p><strong>Other Skills (88%):</strong> PLC Programming, SCADA, Research Writing, LaTeX, Git, Data Analysis</p>

<hr>

<h2>Certifications</h2>
<ul>
  <li><strong>CCNA: Introduction to Networks</strong> — Cisco (2024)</li>
  <li><strong>CCNA: Switching, Routing, and Wireless Essentials</strong> — Cisco (2024)</li>
  <li><strong>CCNA: Enterprise Networking, Security, and Automation</strong> — Cisco (2024)</li>
  <li><strong>PSCAD Power System Simulation</strong> — Manitoba Hydro (2024)</li>
  <li><strong>Research Methodology</strong> — AIUB (2024)</li>
  <li><strong>DIgSILENT PowerFactory</strong> — Professional Training (2024)</li>
</ul>

<hr>

<h2>Awards & Honors</h2>
<ul>
  <li><strong>Dean's List Honors</strong> — AIUB (2023): For Academic Excellence</li>
  <li><strong>Dean's Award — Best Capstone Project</strong> — AIUB (2023): Deep Learning Based ATM-Booth Security System</li>
  <li><strong>Summa-Cum Laude (Gold Medalist)</strong> — AIUB (2023): Highest Distinction for High CGPA</li>
</ul>

<hr>

<h2>Contact</h2>
<p>📧 <a href="mailto:uddin.raihan@bracu.ac.bd">uddin.raihan@bracu.ac.bd</a> | <a href="mailto:raihanraaz.official@gmail.com">raihanraaz.official@gmail.com</a></p>
<p>📱 <a href="https://wa.me/8801970736970">+880 1970-736970</a></p>
<p>📍 Dhaka, Bangladesh</p>
<p>🔗 <a href="https://www.linkedin.com/in/raihanraazofficial/">LinkedIn</a> | <a href="https://github.com/raihanraazofficial">GitHub</a> | <a href="https://scholar.google.com/citations?user=SG5fTiYAAAAJ&hl=en">Google Scholar</a></p>
`.trim();

export default function AdminCV() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');

  const { data: page, isLoading } = useQuery({
    queryKey: ['admin-page-cv'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pages')
        .select('*')
        .eq('slug', 'cv')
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
      setTitle('Curriculum Vitae');
      setContent(DEFAULT_CV_CONTENT);
      setMetaTitle('CV - Raihan Raaz | AI/ML Researcher');
      setMetaDescription('Curriculum Vitae of Raihan Raaz - AI/ML Researcher, Research Assistant at BRAC University. Education, experience, skills, certifications, and awards.');
    }
  }, [page, isLoading]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const pageData = {
        title,
        content,
        meta_title: metaTitle,
        meta_description: metaDescription,
        slug: 'cv',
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
      queryClient.invalidateQueries({ queryKey: ['admin-page-cv'] });
      toast({ title: 'CV page saved successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const handleResetToDefault = () => {
    setTitle('Curriculum Vitae');
    setContent(DEFAULT_CV_CONTENT);
    setMetaTitle('CV - Raihan Raaz | AI/ML Researcher');
    setMetaDescription('Curriculum Vitae of Raihan Raaz - AI/ML Researcher, Research Assistant at BRAC University. Education, experience, skills, certifications, and awards.');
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
          <h2 className="text-2xl font-bold">CV / Resume Page</h2>
          <p className="text-muted-foreground">
            {page ? 'Edit your CV/resume content' : '⚠️ Not saved yet — click Save to publish'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleResetToDefault}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset Default
          </Button>
          <Button variant="outline" asChild>
            <a href="/cv" target="_blank" rel="noopener noreferrer">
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
                  placeholder="Curriculum Vitae"
                />
              </div>

              <div className="space-y-2">
                <Label>Page Content</Label>
                <RichTextEditor
                  value={content}
                  onChange={setContent}
                  placeholder="Write your CV content here..."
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
                  placeholder="CV - Your Name"
                />
                <p className="text-xs text-muted-foreground">{metaTitle.length}/60 characters</p>
              </div>

              <div className="space-y-2">
                <Label>Meta Description</Label>
                <Textarea
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Professional CV and resume..."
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
                <li>• Use H2 headings for sections (Education, Experience, etc.)</li>
                <li>• Use bullet lists for responsibilities</li>
                <li>• Add links to institutions and projects</li>
                <li>• Bold important achievements</li>
                <li>• Click <strong>Save</strong> to publish to /cv</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
