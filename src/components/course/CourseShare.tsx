import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { Share2, Copy, Facebook, Twitter, Linkedin, Mail } from 'lucide-react';

interface CourseShareProps {
  courseTitle: string;
  courseSlug: string;
  variant?: 'icon' | 'button';
}

export function CourseShare({ courseTitle, courseSlug, variant = 'icon' }: CourseShareProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  
  const shareUrl = `${window.location.origin}/courses/${courseSlug}`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(courseTitle);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({ title: 'Link copied!', description: 'Course link copied to clipboard' });
      setOpen(false);
    } catch (err) {
      toast({ title: 'Failed to copy', variant: 'destructive' });
    }
  };

  const shareLinks = [
    {
      name: 'Copy Link',
      icon: Copy,
      action: copyLink,
    },
    {
      name: 'Facebook',
      icon: Facebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      name: 'Twitter',
      icon: Twitter,
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    },
    {
      name: 'LinkedIn',
      icon: Linkedin,
      href: `https://www.linkedin.com/shareArticle?mini=true&url=${encodedUrl}&title=${encodedTitle}`,
    },
    {
      name: 'Email',
      icon: Mail,
      href: `mailto:?subject=${encodedTitle}&body=Check out this course: ${shareUrl}`,
    },
  ];

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        {variant === 'icon' ? (
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-slate-400 hover:text-white hover:bg-slate-700/50"
          >
            <Share2 className="h-4 w-4" />
          </Button>
        ) : (
          <Button variant="outline" className="border-slate-600 text-slate-300">
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {shareLinks.map((link) => (
          <DropdownMenuItem 
            key={link.name}
            onClick={() => {
              if (link.action) {
                link.action();
              } else if (link.href) {
                window.open(link.href, '_blank', 'noopener,noreferrer');
                setOpen(false);
              }
            }}
            className="cursor-pointer"
          >
            <link.icon className="h-4 w-4 mr-2" />
            {link.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
