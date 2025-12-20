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

interface ProductShareProps {
  productTitle: string;
  productSlug: string;
  variant?: 'icon' | 'button';
}

export function ProductShare({ productTitle, productSlug, variant = 'icon' }: ProductShareProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  
  const shareUrl = `${window.location.origin}/products/${productSlug}`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(productTitle);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({ title: 'লিংক কপি হয়েছে!', description: 'প্রোডাক্ট লিংক ক্লিপবোর্ডে কপি হয়েছে' });
      setOpen(false);
    } catch (err) {
      toast({ title: 'কপি করতে ব্যর্থ', variant: 'destructive' });
    }
  };

  const shareLinks = [
    {
      name: 'লিংক কপি',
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
      href: `mailto:?subject=${encodedTitle}&body=এই প্রোডাক্টটি দেখুন: ${shareUrl}`,
    },
  ];

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        {variant === 'icon' ? (
          <Button 
            variant="outline" 
            size="icon" 
          >
            <Share2 className="h-4 w-4" />
          </Button>
        ) : (
          <Button variant="outline">
            <Share2 className="h-4 w-4 mr-2" />
            শেয়ার করুন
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
