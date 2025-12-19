import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Plus, Pencil, Trash2, Award, Check, Loader2, BarChart3 } from 'lucide-react';
import { CertificateAnalytics } from '@/components/certificates/CertificateAnalytics';

interface CertificateTemplate {
  id: string;
  name: string;
  description: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  text_color: string;
  background_style: string;
  border_style: string;
  logo_url: string | null;
  signature_name: string | null;
  signature_title: string | null;
  second_signature_name: string | null;
  second_signature_title: string | null;
  footer_text: string | null;
  show_qr_code: boolean;
  show_duration: boolean;
  is_default: boolean;
}

const defaultTemplate: Partial<CertificateTemplate> = {
  name: '',
  description: '',
  primary_color: '#d97706',
  secondary_color: '#f59e0b',
  accent_color: '#fef3c7',
  text_color: '#1c1917',
  background_style: 'gradient',
  border_style: 'double',
  signature_name: 'Course Director',
  signature_title: 'Authorized Signature',
  show_qr_code: true,
  show_duration: true,
  is_default: false,
};

export default function CertificateTemplates() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<CertificateTemplate | null>(null);
  const [formData, setFormData] = useState<Partial<CertificateTemplate>>(defaultTemplate);

  const { data: templates, isLoading } = useQuery({
    queryKey: ['certificate-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('certificate_templates')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as CertificateTemplate[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: Partial<CertificateTemplate>) => {
      if (editingTemplate) {
        const { id, ...updateData } = data;
        const { error } = await supabase
          .from('certificate_templates')
          .update(updateData)
          .eq('id', editingTemplate.id);
        if (error) throw error;
      } else {
        const insertData = {
          name: data.name!,
          description: data.description,
          primary_color: data.primary_color,
          secondary_color: data.secondary_color,
          accent_color: data.accent_color,
          text_color: data.text_color,
          background_style: data.background_style,
          border_style: data.border_style,
          logo_url: data.logo_url,
          signature_name: data.signature_name,
          signature_title: data.signature_title,
          second_signature_name: data.second_signature_name,
          second_signature_title: data.second_signature_title,
          footer_text: data.footer_text,
          show_qr_code: data.show_qr_code,
          show_duration: data.show_duration,
          is_default: data.is_default,
        };
        const { error } = await supabase
          .from('certificate_templates')
          .insert(insertData);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['certificate-templates'] });
      toast({ title: editingTemplate ? 'Template updated' : 'Template created' });
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('certificate_templates')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['certificate-templates'] });
      toast({ title: 'Template deleted' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: async (id: string) => {
      // Unset all defaults first
      await supabase
        .from('certificate_templates')
        .update({ is_default: false })
        .neq('id', id);
      // Set the new default
      const { error } = await supabase
        .from('certificate_templates')
        .update({ is_default: true })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['certificate-templates'] });
      toast({ title: 'Default template updated' });
    },
  });

  const handleOpenDialog = (template?: CertificateTemplate) => {
    if (template) {
      setEditingTemplate(template);
      setFormData(template);
    } else {
      setEditingTemplate(null);
      setFormData(defaultTemplate);
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingTemplate(null);
    setFormData(defaultTemplate);
  };

  const handleSave = () => {
    if (!formData.name?.trim()) {
      toast({ title: 'Name is required', variant: 'destructive' });
      return;
    }
    saveMutation.mutate(formData);
  };

  const updateFormData = (key: keyof CertificateTemplate, value: unknown) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Certificates</h1>
          <p className="text-muted-foreground">Manage templates and view analytics</p>
        </div>
      </div>

      <Tabs defaultValue="analytics" className="space-y-6">
        <TabsList>
          <TabsTrigger value="analytics" className="gap-2">
            <BarChart3 className="h-4 w-4" />
            Analytics
          </TabsTrigger>
          <TabsTrigger value="templates" className="gap-2">
            <Award className="h-4 w-4" />
            Templates
          </TabsTrigger>
        </TabsList>

        <TabsContent value="analytics">
          <CertificateAnalytics />
        </TabsContent>

        <TabsContent value="templates" className="space-y-6">
          <div className="flex justify-end">
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()}>
              <Plus className="h-4 w-4 mr-2" />
              New Template
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingTemplate ? 'Edit Template' : 'Create Template'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 py-4">
              {/* Basic Info */}
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label>Template Name *</Label>
                  <Input
                    value={formData.name || ''}
                    onChange={e => updateFormData('name', e.target.value)}
                    placeholder="e.g., Professional Blue"
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Description</Label>
                  <Textarea
                    value={formData.description || ''}
                    onChange={e => updateFormData('description', e.target.value)}
                    placeholder="Brief description of this template"
                    rows={2}
                  />
                </div>
              </div>

              {/* Colors */}
              <div>
                <h3 className="font-medium mb-3">Colors</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Primary Color</Label>
                    <div className="flex gap-2">
                      <Input
                        type="color"
                        value={formData.primary_color || '#d97706'}
                        onChange={e => updateFormData('primary_color', e.target.value)}
                        className="w-12 h-10 p-1"
                      />
                      <Input
                        value={formData.primary_color || '#d97706'}
                        onChange={e => updateFormData('primary_color', e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label>Secondary Color</Label>
                    <div className="flex gap-2">
                      <Input
                        type="color"
                        value={formData.secondary_color || '#f59e0b'}
                        onChange={e => updateFormData('secondary_color', e.target.value)}
                        className="w-12 h-10 p-1"
                      />
                      <Input
                        value={formData.secondary_color || '#f59e0b'}
                        onChange={e => updateFormData('secondary_color', e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label>Accent/Background Color</Label>
                    <div className="flex gap-2">
                      <Input
                        type="color"
                        value={formData.accent_color || '#fef3c7'}
                        onChange={e => updateFormData('accent_color', e.target.value)}
                        className="w-12 h-10 p-1"
                      />
                      <Input
                        value={formData.accent_color || '#fef3c7'}
                        onChange={e => updateFormData('accent_color', e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label>Text Color</Label>
                    <div className="flex gap-2">
                      <Input
                        type="color"
                        value={formData.text_color || '#1c1917'}
                        onChange={e => updateFormData('text_color', e.target.value)}
                        className="w-12 h-10 p-1"
                      />
                      <Input
                        value={formData.text_color || '#1c1917'}
                        onChange={e => updateFormData('text_color', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Styles */}
              <div>
                <h3 className="font-medium mb-3">Style</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Background Style</Label>
                    <Select
                      value={formData.background_style || 'gradient'}
                      onValueChange={v => updateFormData('background_style', v)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="solid">Solid White</SelectItem>
                        <SelectItem value="gradient">Linear Gradient</SelectItem>
                        <SelectItem value="radial">Radial Gradient</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label>Border Style</Label>
                    <Select
                      value={formData.border_style || 'double'}
                      onValueChange={v => updateFormData('border_style', v)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="single">Single Line</SelectItem>
                        <SelectItem value="double">Double Line</SelectItem>
                        <SelectItem value="ornate">Ornate Pattern</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Branding */}
              <div>
                <h3 className="font-medium mb-3">Branding</h3>
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <Label>Logo URL</Label>
                    <Input
                      value={formData.logo_url || ''}
                      onChange={e => updateFormData('logo_url', e.target.value)}
                      placeholder="https://example.com/logo.png"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label>Primary Signature Name</Label>
                      <Input
                        value={formData.signature_name || ''}
                        onChange={e => updateFormData('signature_name', e.target.value)}
                        placeholder="Course Director"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label>Primary Signature Title</Label>
                      <Input
                        value={formData.signature_title || ''}
                        onChange={e => updateFormData('signature_title', e.target.value)}
                        placeholder="Authorized Signature"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label>Second Signature Name (optional)</Label>
                      <Input
                        value={formData.second_signature_name || ''}
                        onChange={e => updateFormData('second_signature_name', e.target.value)}
                        placeholder="Platform Admin"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label>Second Signature Title</Label>
                      <Input
                        value={formData.second_signature_title || ''}
                        onChange={e => updateFormData('second_signature_title', e.target.value)}
                        placeholder="Authorized Signature"
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label>Footer Text</Label>
                    <Input
                      value={formData.footer_text || ''}
                      onChange={e => updateFormData('footer_text', e.target.value)}
                      placeholder="e.g., www.example.com"
                    />
                  </div>
                </div>
              </div>

              {/* Options */}
              <div>
                <h3 className="font-medium mb-3">Display Options</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show QR Code</Label>
                      <p className="text-sm text-muted-foreground">Include scannable verification QR code</p>
                    </div>
                    <Switch
                      checked={formData.show_qr_code !== false}
                      onCheckedChange={v => updateFormData('show_qr_code', v)}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Duration</Label>
                      <p className="text-sm text-muted-foreground">Display course hours on certificate</p>
                    </div>
                    <Switch
                      checked={formData.show_duration !== false}
                      onCheckedChange={v => updateFormData('show_duration', v)}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={handleCloseDialog}>Cancel</Button>
                <Button onClick={handleSave} disabled={saveMutation.isPending}>
                  {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {editingTemplate ? 'Update' : 'Create'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Templates Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {templates?.map(template => (
          <Card key={template.id} className="relative overflow-hidden">
            <div
              className="h-3"
              style={{ background: `linear-gradient(90deg, ${template.primary_color}, ${template.secondary_color})` }}
            />
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5" style={{ color: template.primary_color }} />
                  <CardTitle className="text-lg">{template.name}</CardTitle>
                </div>
                {template.is_default && (
                  <Badge variant="secondary" className="text-xs">Default</Badge>
                )}
              </div>
              {template.description && (
                <p className="text-sm text-muted-foreground">{template.description}</p>
              )}
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2 mb-4">
                <div
                  className="w-6 h-6 rounded border"
                  style={{ backgroundColor: template.primary_color }}
                  title="Primary"
                />
                <div
                  className="w-6 h-6 rounded border"
                  style={{ backgroundColor: template.secondary_color }}
                  title="Secondary"
                />
                <div
                  className="w-6 h-6 rounded border"
                  style={{ backgroundColor: template.accent_color }}
                  title="Accent"
                />
                <div
                  className="w-6 h-6 rounded border"
                  style={{ backgroundColor: template.text_color }}
                  title="Text"
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4">
                <span className="capitalize">{template.border_style} border</span>
                <span>•</span>
                <span className="capitalize">{template.background_style} bg</span>
                {template.show_qr_code && (
                  <>
                    <span>•</span>
                    <span>QR</span>
                  </>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleOpenDialog(template)}
                >
                  <Pencil className="h-3 w-3 mr-1" />
                  Edit
                </Button>
                {!template.is_default && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDefaultMutation.mutate(template.id)}
                    disabled={setDefaultMutation.isPending}
                  >
                    <Check className="h-3 w-3 mr-1" />
                    Set Default
                  </Button>
                )}
                {!template.is_default && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (confirm('Delete this template?')) {
                        deleteMutation.mutate(template.id);
                      }
                    }}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {templates?.length === 0 && (
        <Card className="p-8 text-center">
          <Award className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="font-semibold mb-2">No templates yet</h3>
          <p className="text-muted-foreground mb-4">Create your first certificate template</p>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 mr-2" />
            Create Template
          </Button>
        </Card>
      )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
