import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, FileCode, FileArchive, Download, ExternalLink, Link as LinkIcon } from 'lucide-react';

interface Material {
  type: string;
  name: string;
  url: string;
}

interface LessonMaterialsDisplayProps {
  materials: Material[];
}

export function LessonMaterialsDisplay({ materials }: LessonMaterialsDisplayProps) {
  if (!materials || materials.length === 0) return null;

  const getIcon = (type: string) => {
    switch (type) {
      case 'pdf':
      case 'doc':
        return <FileText className="h-5 w-5" />;
      case 'py':
      case 'js':
        return <FileCode className="h-5 w-5" />;
      case 'zip':
        return <FileArchive className="h-5 w-5" />;
      case 'drive':
        return <LinkIcon className="h-5 w-5" />;
      default:
        return <Download className="h-5 w-5" />;
    }
  };

  const getButtonVariant = (type: string) => {
    if (type === 'drive') return 'default';
    return 'outline';
  };

  const isDriveLink = (url: string) => {
    return url.includes('drive.google.com') || url.includes('docs.google.com');
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Download className="h-5 w-5" />
          Lesson Materials
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {materials.map((material, index) => (
          <Button
            key={index}
            variant={getButtonVariant(material.type)}
            className="w-full justify-start gap-3 h-auto py-3"
            asChild
          >
            <a
              href={material.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {getIcon(material.type)}
              <span className="flex-1 text-left">
                <span className="block font-medium">{material.name}</span>
                <span className="text-xs text-muted-foreground">
                  {isDriveLink(material.url) ? 'Google Drive' : material.type.toUpperCase()}
                </span>
              </span>
              <ExternalLink className="h-4 w-4 opacity-50" />
            </a>
          </Button>
        ))}
      </CardContent>
    </Card>
  );
}
