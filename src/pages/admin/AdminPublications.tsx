import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Plus, Edit, Trash2, ExternalLink, FileText, Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface Publication {
  id: string;
  title: string;
  slug: string;
  abstract: string | null;
  authors: string[];
  publication_type: string | null;
  journal_name: string | null;
  conference_name: string | null;
  year: number;
  month: number | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  doi: string | null;
  external_url: string | null;
  pdf_url: string | null;
  keywords: string[] | null;
  citation_count: number | null;
  is_featured: boolean | null;
}

export default function AdminPublications() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPub, setEditingPub] = useState<Publication | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [abstract, setAbstract] = useState('');
  const [authors, setAuthors] = useState('');
  const [publicationType, setPublicationType] = useState('journal');
  const [journalName, setJournalName] = useState('');
  const [conferenceName, setConferenceName] = useState('');
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [doi, setDoi] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [keywords, setKeywords] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);

  const { data: publications, isLoading } = useQuery({
    queryKey: ['admin-publications'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('publications')
        .select('*')
        .order('year', { ascending: false });
      if (error) throw error;
      return data as Publication[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: {
      title: string;
      slug: string;
      abstract: string | null;
      authors: string[];
      publication_type: string;
      journal_name: string | null;
      conference_name: string | null;
      year: number;
      doi: string | null;
      external_url: string | null;
      pdf_url: string | null;
      keywords: string[] | null;
      is_featured: boolean;
    }) => {
      if (editingPub) {
        const { error } = await supabase
          .from('publications')
          .update(data)
          .eq('id', editingPub.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('publications').insert([data]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-publications'] });
      toast({ title: editingPub ? 'Publication updated' : 'Publication created' });
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('publications').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-publications'] });
      toast({ title: 'Publication deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingPub(null);
    setTitle('');
    setSlug('');
    setAbstract('');
    setAuthors('');
    setPublicationType('journal');
    setJournalName('');
    setConferenceName('');
    setYear(new Date().getFullYear().toString());
    setDoi('');
    setExternalUrl('');
    setPdfUrl('');
    setKeywords('');
    setIsFeatured(false);
  };

  const handleEdit = (pub: Publication) => {
    setEditingPub(pub);
    setTitle(pub.title);
    setSlug(pub.slug);
    setAbstract(pub.abstract || '');
    setAuthors(pub.authors?.join(', ') || '');
    setPublicationType(pub.publication_type || 'journal');
    setJournalName(pub.journal_name || '');
    setConferenceName(pub.conference_name || '');
    setYear(pub.year.toString());
    setDoi(pub.doi || '');
    setExternalUrl(pub.external_url || '');
    setPdfUrl(pub.pdf_url || '');
    setKeywords(pub.keywords?.join(', ') || '');
    setIsFeatured(pub.is_featured || false);
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!title || !slug || !authors || !year) {
      toast({ title: 'Title, slug, authors, and year are required', variant: 'destructive' });
      return;
    }

    saveMutation.mutate({
      title,
      slug,
      abstract: abstract || null,
      authors: authors.split(',').map(a => a.trim()),
      publication_type: publicationType,
      journal_name: journalName || null,
      conference_name: conferenceName || null,
      year: parseInt(year),
      doi: doi || null,
      external_url: externalUrl || null,
      pdf_url: pdfUrl || null,
      keywords: keywords ? keywords.split(',').map(k => k.trim()) : null,
      is_featured: isFeatured,
    });
  };

  const generateSlug = () => {
    setSlug(title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Publications</h2>
          <p className="text-muted-foreground">Manage your academic publications</p>
        </div>
        <Button onClick={() => { handleCloseDialog(); setDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          Add Publication
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Authors</TableHead>
                <TableHead>Year</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 5 }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-20" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : publications?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No publications yet
                  </TableCell>
                </TableRow>
              ) : (
                publications?.map((pub) => (
                  <TableRow key={pub.id}>
                    <TableCell>
                      <p className="font-medium line-clamp-2">{pub.title}</p>
                      {pub.is_featured && <Badge className="mt-1" variant="secondary">Featured</Badge>}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">{pub.authors?.join(', ')}</TableCell>
                    <TableCell>{pub.year}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{pub.publication_type}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {pub.external_url && (
                        <Button variant="ghost" size="icon" asChild>
                          <a href={pub.external_url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                      {pub.pdf_url && (
                        <Button variant="ghost" size="icon" asChild>
                          <a href={pub.pdf_url} target="_blank" rel="noopener noreferrer">
                            <FileText className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(pub)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => deleteMutation.mutate(pub.id)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={(open) => !open && handleCloseDialog()}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPub ? 'Edit Publication' : 'Add Publication'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Publication title"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Slug *</Label>
                <div className="flex gap-2">
                  <Input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="publication-slug"
                  />
                  <Button type="button" variant="outline" onClick={generateSlug}>Generate</Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Year *</Label>
                <Input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  placeholder="2024"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Authors * (comma-separated)</Label>
              <Input
                value={authors}
                onChange={(e) => setAuthors(e.target.value)}
                placeholder="John Doe, Jane Smith"
              />
            </div>

            <div className="space-y-2">
              <Label>Abstract</Label>
              <Textarea
                value={abstract}
                onChange={(e) => setAbstract(e.target.value)}
                placeholder="Publication abstract..."
                rows={4}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={publicationType} onValueChange={setPublicationType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="journal">Journal Article</SelectItem>
                    <SelectItem value="conference">Conference Paper</SelectItem>
                    <SelectItem value="book_chapter">Book Chapter</SelectItem>
                    <SelectItem value="thesis">Thesis</SelectItem>
                    <SelectItem value="preprint">Preprint</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{publicationType === 'conference' ? 'Conference' : 'Journal'} Name</Label>
                <Input
                  value={publicationType === 'conference' ? conferenceName : journalName}
                  onChange={(e) => publicationType === 'conference' ? setConferenceName(e.target.value) : setJournalName(e.target.value)}
                  placeholder="Publication venue"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>DOI</Label>
                <Input
                  value={doi}
                  onChange={(e) => setDoi(e.target.value)}
                  placeholder="10.xxxx/xxxxx"
                />
              </div>
              <div className="space-y-2">
                <Label>External URL</Label>
                <Input
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>PDF URL</Label>
                <Input
                  value={pdfUrl}
                  onChange={(e) => setPdfUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              <div className="space-y-2">
                <Label>Keywords (comma-separated)</Label>
                <Input
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="machine learning, AI"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              <Label>Featured</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseDialog}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={saveMutation.isPending}>
              {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingPub ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}