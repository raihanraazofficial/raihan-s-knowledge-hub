import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Trash2, FileText, Link as LinkIcon, Download, FileCode, FileArchive } from 'lucide-react';

interface Material {
  type: string;
  name: string;
  url: string;
  extension?: string;
}

interface LessonMaterialsEditorProps {
  materials: Material[];
  onChange: (materials: Material[]) => void;
}

const FILE_TYPES = [
  { value: 'pdf', label: 'PDF', icon: FileText },
  { value: 'doc', label: 'Word Document', icon: FileText },
  { value: 'zip', label: 'ZIP Archive', icon: FileArchive },
  { value: 'py', label: 'Python File', icon: FileCode },
  { value: 'js', label: 'JavaScript File', icon: FileCode },
  { value: 'other', label: 'Other File', icon: Download },
  { value: 'drive', label: 'Google Drive Link', icon: LinkIcon },
];

export function LessonMaterialsEditor({ materials, onChange }: LessonMaterialsEditorProps) {
  const [newMaterial, setNewMaterial] = useState<Material>({ type: 'drive', name: '', url: '' });

  const addMaterial = () => {
    if (!newMaterial.name || !newMaterial.url) return;
    onChange([...materials, { ...newMaterial }]);
    setNewMaterial({ type: 'drive', name: '', url: '' });
  };

  const removeMaterial = (index: number) => {
    onChange(materials.filter((_, i) => i !== index));
  };

  const getIcon = (type: string) => {
    const fileType = FILE_TYPES.find(ft => ft.value === type);
    const Icon = fileType?.icon || Download;
    return <Icon className="h-4 w-4" />;
  };

  return (
    <div className="space-y-4">
      <Label className="text-sm font-medium">Lesson Materials (Drive Links, PDFs, etc.)</Label>
      
      {/* Existing materials */}
      {materials.length > 0 && (
        <div className="space-y-2">
          {materials.map((material, index) => (
            <Card key={index} className="bg-muted/30">
              <CardContent className="p-3 flex items-center gap-3">
                {getIcon(material.type)}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{material.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{material.url}</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeMaterial(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add new material */}
      <div className="grid gap-3 p-4 border rounded-lg bg-background">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">File Type</Label>
            <Select
              value={newMaterial.type}
              onValueChange={(value) => setNewMaterial({ ...newMaterial, type: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FILE_TYPES.map(type => (
                  <SelectItem key={type.value} value={type.value}>
                    <span className="flex items-center gap-2">
                      <type.icon className="h-4 w-4" />
                      {type.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Material Name</Label>
            <Input
              placeholder="e.g., Course Slides"
              value={newMaterial.name}
              onChange={(e) => setNewMaterial({ ...newMaterial, name: e.target.value })}
            />
          </div>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">URL (Google Drive, Direct Link, etc.)</Label>
          <Input
            placeholder="https://drive.google.com/... or direct file URL"
            value={newMaterial.url}
            onChange={(e) => setNewMaterial({ ...newMaterial, url: e.target.value })}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addMaterial}
          disabled={!newMaterial.name || !newMaterial.url}
          className="w-fit"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Material
        </Button>
      </div>
    </div>
  );
}
