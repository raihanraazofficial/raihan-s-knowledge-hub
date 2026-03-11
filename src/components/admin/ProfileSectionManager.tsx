import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Plus, Pencil, Trash2, Save, X, GripVertical, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface SectionManagerProps {
  table: string;
  title: string;
  fields: FieldConfig[];
  queryKey: string;
}

interface FieldConfig {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'switch' | 'array';
  placeholder?: string;
  defaultValue?: any;
}

export function ProfileSectionManager({ table, title, fields, queryKey }: SectionManagerProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editingItem, setEditingItem] = useState<any>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState<Record<string, any>>({});

  const { data: items = [], isLoading } = useQuery({
    queryKey: [queryKey],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(table as any)
        .select('*')
        .order('order_index', { ascending: true });
      if (error) throw error;
      return data || [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: Record<string, any>) => {
      if (editingItem) {
        const { error } = await supabase
          .from(table as any)
          .update(data)
          .eq('id', editingItem.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from(table as any)
          .insert([{ ...data, order_index: items.length }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      toast({ title: editingItem ? 'Updated successfully' : 'Added successfully' });
      closeDialog();
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from(table as any)
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      toast({ title: 'Deleted successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const openDialog = (item?: any) => {
    if (item) {
      setEditingItem(item);
      const data: Record<string, any> = {};
      fields.forEach(f => {
        data[f.name] = item[f.name] ?? f.defaultValue ?? '';
      });
      setFormData(data);
    } else {
      setEditingItem(null);
      const data: Record<string, any> = {};
      fields.forEach(f => {
        data[f.name] = f.defaultValue ?? (f.type === 'switch' ? false : f.type === 'number' ? 0 : f.type === 'array' ? [] : '');
      });
      setFormData(data);
    }
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingItem(null);
    setFormData({});
  };

  const handleSave = () => {
    const dataToSave: Record<string, any> = {};
    fields.forEach(f => {
      if (f.type === 'array') {
        dataToSave[f.name] = typeof formData[f.name] === 'string' 
          ? formData[f.name].split('\n').filter((s: string) => s.trim())
          : formData[f.name] || [];
      } else {
        dataToSave[f.name] = formData[f.name];
      }
    });
    saveMutation.mutate(dataToSave);
  };

  const getDisplayValue = (item: any) => {
    const titleField = fields.find(f => f.name === 'title' || f.name === 'name' || f.name === 'degree');
    const subtitleField = fields.find(f => f.name === 'organization' || f.name === 'institution' || f.name === 'category' || f.name === 'program');
    return {
      title: titleField ? item[titleField.name] : 'Item',
      subtitle: subtitleField ? item[subtitleField.name] : '',
    };
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-lg">{title}</CardTitle>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" onClick={() => openDialog()}>
              <Plus className="h-4 w-4 mr-1" />
              Add
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingItem ? `Edit ${title}` : `Add ${title}`}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              {fields.map(field => (
                <div key={field.name} className="space-y-2">
                  <Label>{field.label}</Label>
                  {field.type === 'text' && (
                    <Input
                      value={formData[field.name] || ''}
                      onChange={e => setFormData(prev => ({ ...prev, [field.name]: e.target.value }))}
                      placeholder={field.placeholder}
                    />
                  )}
                  {field.type === 'textarea' && (
                    <Textarea
                      value={formData[field.name] || ''}
                      onChange={e => setFormData(prev => ({ ...prev, [field.name]: e.target.value }))}
                      placeholder={field.placeholder}
                      rows={3}
                    />
                  )}
                  {field.type === 'number' && (
                    <Input
                      type="number"
                      value={formData[field.name] || 0}
                      onChange={e => setFormData(prev => ({ ...prev, [field.name]: parseInt(e.target.value) || 0 }))}
                      placeholder={field.placeholder}
                    />
                  )}
                  {field.type === 'switch' && (
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={formData[field.name] || false}
                        onCheckedChange={val => setFormData(prev => ({ ...prev, [field.name]: val }))}
                      />
                      <span className="text-sm text-muted-foreground">{formData[field.name] ? 'Yes' : 'No'}</span>
                    </div>
                  )}
                  {field.type === 'array' && (
                    <Textarea
                      value={Array.isArray(formData[field.name]) ? formData[field.name].join('\n') : formData[field.name] || ''}
                      onChange={e => setFormData(prev => ({ ...prev, [field.name]: e.target.value }))}
                      placeholder={field.placeholder || 'One item per line'}
                      rows={4}
                    />
                  )}
                </div>
              ))}
              <div className="flex gap-2 pt-4">
                <Button onClick={handleSave} disabled={saveMutation.isPending} className="flex-1">
                  {saveMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                  {editingItem ? 'Update' : 'Add'}
                </Button>
                <Button variant="outline" onClick={closeDialog}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No items yet. Click Add to create one.</p>
        ) : (
          <div className="space-y-2">
            {items.map((item: any) => {
              const display = getDisplayValue(item);
              return (
                <div key={item.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors">
                  <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{display.title}</p>
                    {display.subtitle && <p className="text-xs text-muted-foreground truncate">{display.subtitle}</p>}
                  </div>
                  {item.is_current && <Badge className="bg-green-500 text-white border-0 text-xs">Current</Badge>}
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDialog(item)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-destructive hover:text-destructive" 
                      onClick={() => {
                        if (confirm('Are you sure you want to delete this?')) {
                          deleteMutation.mutate(item.id);
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
