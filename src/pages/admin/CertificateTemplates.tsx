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
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { Plus, Pencil, Trash2, Award, Check, Loader2, BarChart3, Eye, Palette, Type, Layout } from 'lucide-react';
import { CertificateAnalytics } from '@/components/certificates/CertificateAnalytics';
import { CertificatePreview } from '@/components/certificates/CertificatePreview';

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
  header_font?: string;
  body_font?: string;
  name_font?: string;
  layout_orientation?: string;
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
  header_font: 'Cinzel',
  body_font: 'Cormorant Garamond',
  name_font: 'Great Vibes',
  layout_orientation: 'horizontal',
};

const fontOptions = [
  { value: 'cinzel', label: 'Cinzel (Elegant Serif)' },
  { value: 'playfair', label: 'Playfair Display (Classic)' },
  { value: 'cormorant', label: 'Cormorant Garamond (Refined)' },
  { value: 'greatVibes', label: 'Great Vibes (Script)' },
  { value: 'pinyon', label: 'Pinyon Script (Formal)' },
  { value: 'inter', label: 'Inter (Modern Sans)' },
  { value: 'roboto', label: 'Roboto (Clean Sans)' },
  { value: 'lora', label: 'Lora (Readable Serif)' },
];

const colorPresets = [
  { name: 'Gold Classic', primary: '#d97706', secondary: '#f59e0b', accent: '#fef3c7', text: '#1c1917' },
  { name: 'Royal Blue', primary: '#1e40af', secondary: '#3b82f6', accent: '#dbeafe', text: '#1e293b' },
  { name: 'Emerald', primary: '#047857', secondary: '#10b981', accent: '#d1fae5', text: '#1e293b' },
  { name: 'Burgundy', primary: '#991b1b', secondary: '#dc2626', accent: '#fee2e2', text: '#1c1917' },
  { name: 'Purple Elegance', primary: '#7c3aed', secondary: '#a78bfa', accent: '#ede9fe', text: '#1e293b' },
  { name: 'Midnight', primary: '#475569', secondary: '#94a3b8', accent: '#f1f5f9', text: '#0f172a' },
];

export default function CertificateTemplates() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<CertificateTemplate | null>(null);
  const [formData, setFormData] = useState<Partial<CertificateTemplate>>(defaultTemplate);
  const [activeEditorTab, setActiveEditorTab] = useState('colors');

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
          header_font: data.header_font,
          body_font: data.body_font,
          name_font: data.name_font,
          layout_orientation: data.layout_orientation,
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
      await supabase
        .from('certificate_templates')
        .update({ is_default: false })
        .neq('id', id);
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
    setActiveEditorTab('colors');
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

  const applyColorPreset = (preset: typeof colorPresets[0]) => {
    setFormData(prev => ({
      ...prev,
      primary_color: preset.primary,
      secondary_color: preset.secondary,
      accent_color: preset.accent,
      text_color: preset.text,
    }));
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
              <DialogContent className="max-w-6xl max-h-[95vh] p-0">
                <DialogHeader className="p-6 pb-0">
                  <DialogTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5" />
                    {editingTemplate ? 'Edit Template' : 'Create Template'}
                  </DialogTitle>
                </DialogHeader>
                
                <div className="flex h-[calc(95vh-100px)]">
                  {/* Left Side - Form */}
                  <div className="w-1/2 border-r">
                    <ScrollArea className="h-full">
                      <div className="p-6 space-y-6">
                        {/* Basic Info */}
                        <div className="space-y-4">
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
                              placeholder="Brief description"
                              rows={2}
                            />
                          </div>
                        </div>

                        {/* Editor Tabs */}
                        <Tabs value={activeEditorTab} onValueChange={setActiveEditorTab}>
                          <TabsList className="grid w-full grid-cols-4">
                            <TabsTrigger value="colors" className="gap-1.5 text-xs">
                              <Palette className="h-3 w-3" />
                              Colors
                            </TabsTrigger>
                            <TabsTrigger value="fonts" className="gap-1.5 text-xs">
                              <Type className="h-3 w-3" />
                              Fonts
                            </TabsTrigger>
                            <TabsTrigger value="layout" className="gap-1.5 text-xs">
                              <Layout className="h-3 w-3" />
                              Layout
                            </TabsTrigger>
                            <TabsTrigger value="branding" className="gap-1.5 text-xs">
                              <Award className="h-3 w-3" />
                              Branding
                            </TabsTrigger>
                          </TabsList>

                          {/* Colors Tab */}
                          <TabsContent value="colors" className="space-y-4 mt-4">
                            <div>
                              <Label className="text-xs text-muted-foreground">Color Presets</Label>
                              <div className="grid grid-cols-3 gap-2 mt-2">
                                {colorPresets.map((preset) => (
                                  <Button
                                    key={preset.name}
                                    variant="outline"
                                    size="sm"
                                    className="h-auto py-2 flex flex-col items-center gap-1"
                                    onClick={() => applyColorPreset(preset)}
                                  >
                                    <div className="flex gap-1">
                                      <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: preset.primary }} />
                                      <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: preset.secondary }} />
                                    </div>
                                    <span className="text-[10px]">{preset.name}</span>
                                  </Button>
                                ))}
                              </div>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4">
                              <div className="grid gap-2">
                                <Label className="text-xs">Primary Color</Label>
                                <div className="flex gap-2">
                                  <Input
                                    type="color"
                                    value={formData.primary_color || '#d97706'}
                                    onChange={e => updateFormData('primary_color', e.target.value)}
                                    className="w-10 h-9 p-1 cursor-pointer"
                                  />
                                  <Input
                                    value={formData.primary_color || '#d97706'}
                                    onChange={e => updateFormData('primary_color', e.target.value)}
                                    className="flex-1"
                                  />
                                </div>
                              </div>
                              <div className="grid gap-2">
                                <Label className="text-xs">Secondary Color</Label>
                                <div className="flex gap-2">
                                  <Input
                                    type="color"
                                    value={formData.secondary_color || '#f59e0b'}
                                    onChange={e => updateFormData('secondary_color', e.target.value)}
                                    className="w-10 h-9 p-1 cursor-pointer"
                                  />
                                  <Input
                                    value={formData.secondary_color || '#f59e0b'}
                                    onChange={e => updateFormData('secondary_color', e.target.value)}
                                    className="flex-1"
                                  />
                                </div>
                              </div>
                              <div className="grid gap-2">
                                <Label className="text-xs">Background Color</Label>
                                <div className="flex gap-2">
                                  <Input
                                    type="color"
                                    value={formData.accent_color || '#fef3c7'}
                                    onChange={e => updateFormData('accent_color', e.target.value)}
                                    className="w-10 h-9 p-1 cursor-pointer"
                                  />
                                  <Input
                                    value={formData.accent_color || '#fef3c7'}
                                    onChange={e => updateFormData('accent_color', e.target.value)}
                                    className="flex-1"
                                  />
                                </div>
                              </div>
                              <div className="grid gap-2">
                                <Label className="text-xs">Text Color</Label>
                                <div className="flex gap-2">
                                  <Input
                                    type="color"
                                    value={formData.text_color || '#1c1917'}
                                    onChange={e => updateFormData('text_color', e.target.value)}
                                    className="w-10 h-9 p-1 cursor-pointer"
                                  />
                                  <Input
                                    value={formData.text_color || '#1c1917'}
                                    onChange={e => updateFormData('text_color', e.target.value)}
                                    className="flex-1"
                                  />
                                </div>
                              </div>
                            </div>
                          </TabsContent>

                          {/* Fonts Tab */}
                          <TabsContent value="fonts" className="space-y-4 mt-4">
                            <div className="grid gap-4">
                              <div className="grid gap-2">
                                <Label className="text-xs">Header Font (RR Academy, Certificate)</Label>
                                <Select
                                  value={formData.header_font || 'cinzel'}
                                  onValueChange={v => updateFormData('header_font', v)}
                                >
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {fontOptions.map(font => (
                                      <SelectItem key={font.value} value={font.value}>
                                        {font.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="grid gap-2">
                                <Label className="text-xs">Recipient Name Font</Label>
                                <Select
                                  value={formData.name_font || 'greatVibes'}
                                  onValueChange={v => updateFormData('name_font', v)}
                                >
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {fontOptions.map(font => (
                                      <SelectItem key={font.value} value={font.value}>
                                        {font.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="grid gap-2">
                                <Label className="text-xs">Body Text Font</Label>
                                <Select
                                  value={formData.body_font || 'inter'}
                                  onValueChange={v => updateFormData('body_font', v)}
                                >
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {fontOptions.map(font => (
                                      <SelectItem key={font.value} value={font.value}>
                                        {font.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                          </TabsContent>

                          {/* Layout Tab */}
                          <TabsContent value="layout" className="space-y-4 mt-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="grid gap-2">
                                <Label className="text-xs">Orientation</Label>
                                <Select
                                  value={formData.layout_orientation || 'horizontal'}
                                  onValueChange={v => updateFormData('layout_orientation', v)}
                                >
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="horizontal">Horizontal (Landscape)</SelectItem>
                                    <SelectItem value="vertical">Vertical (Portrait)</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="grid gap-2">
                                <Label className="text-xs">Background Style</Label>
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
                                <Label className="text-xs">Border Style</Label>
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
                            <div className="space-y-3 pt-2">
                              <div className="flex items-center justify-between">
                                <div>
                                  <Label className="text-xs">Show QR Code</Label>
                                  <p className="text-[10px] text-muted-foreground">Verification QR code</p>
                                </div>
                                <Switch
                                  checked={formData.show_qr_code !== false}
                                  onCheckedChange={v => updateFormData('show_qr_code', v)}
                                />
                              </div>
                              <div className="flex items-center justify-between">
                                <div>
                                  <Label className="text-xs">Show Duration</Label>
                                  <p className="text-[10px] text-muted-foreground">Display course hours</p>
                                </div>
                                <Switch
                                  checked={formData.show_duration !== false}
                                  onCheckedChange={v => updateFormData('show_duration', v)}
                                />
                              </div>
                            </div>
                          </TabsContent>

                          {/* Branding Tab */}
                          <TabsContent value="branding" className="space-y-4 mt-4">
                            <div className="grid gap-4">
                              <div className="grid gap-2">
                                <Label className="text-xs">Logo URL</Label>
                                <Input
                                  value={formData.logo_url || ''}
                                  onChange={e => updateFormData('logo_url', e.target.value)}
                                  placeholder="https://example.com/logo.png"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                  <Label className="text-xs">Primary Signature Name</Label>
                                  <Input
                                    value={formData.signature_name || ''}
                                    onChange={e => updateFormData('signature_name', e.target.value)}
                                    placeholder="Course Director"
                                  />
                                </div>
                                <div className="grid gap-2">
                                  <Label className="text-xs">Primary Signature Title</Label>
                                  <Input
                                    value={formData.signature_title || ''}
                                    onChange={e => updateFormData('signature_title', e.target.value)}
                                    placeholder="Authorized Signature"
                                  />
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                  <Label className="text-xs">Second Signature Name</Label>
                                  <Input
                                    value={formData.second_signature_name || ''}
                                    onChange={e => updateFormData('second_signature_name', e.target.value)}
                                    placeholder="Platform Admin"
                                  />
                                </div>
                                <div className="grid gap-2">
                                  <Label className="text-xs">Second Signature Title</Label>
                                  <Input
                                    value={formData.second_signature_title || ''}
                                    onChange={e => updateFormData('second_signature_title', e.target.value)}
                                    placeholder="Authorized Signature"
                                  />
                                </div>
                              </div>
                              <div className="grid gap-2">
                                <Label className="text-xs">Footer Text</Label>
                                <Input
                                  value={formData.footer_text || ''}
                                  onChange={e => updateFormData('footer_text', e.target.value)}
                                  placeholder="e.g., www.raihanraaz.me"
                                />
                              </div>
                            </div>
                          </TabsContent>
                        </Tabs>

                        <div className="flex justify-end gap-2 pt-4 border-t">
                          <Button variant="outline" onClick={handleCloseDialog}>Cancel</Button>
                          <Button onClick={handleSave} disabled={saveMutation.isPending}>
                            {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                            {editingTemplate ? 'Update' : 'Create'}
                          </Button>
                        </div>
                      </div>
                    </ScrollArea>
                  </div>

                  {/* Right Side - Live Preview */}
                  <div className="w-1/2 bg-muted/30 flex flex-col">
                    <div className="p-4 border-b bg-background/50 flex items-center gap-2">
                      <Eye className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Live Preview</span>
                    </div>
                    <div className="flex-1 flex items-center justify-center p-6 overflow-auto">
                      <CertificatePreview template={formData} scale={0.65} />
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Templates Grid */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {templates?.map(template => (
              <Card key={template.id} className="relative overflow-hidden group">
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
