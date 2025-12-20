import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { Check, ChevronsUpDown, X, Plus, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Tag {
  id: string;
  name: string;
  slug: string;
}

interface TagSelectorProps {
  value: string[];
  onChange: (value: string[]) => void;
  className?: string;
}

export function TagSelector({ value, onChange, className }: TagSelectorProps) {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: tags = [], refetch } = useQuery({
    queryKey: ['blog-tags'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('blog_tags')
        .select('id, name, slug')
        .order('name');
      if (error) throw error;
      return data as Tag[];
    },
  });

  const createTagMutation = useMutation({
    mutationFn: async (name: string) => {
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();

      const { data, error } = await supabase
        .from('blog_tags')
        .insert({ name, slug })
        .select('id, name, slug')
        .single();
      
      if (error) throw error;
      return data as Tag;
    },
    onSuccess: (newTag) => {
      queryClient.invalidateQueries({ queryKey: ['blog-tags'] });
      onChange([...value, newTag.id]);
      setSearchValue('');
      setIsCreating(false);
      toast({ title: `Tag "${newTag.name}" created` });
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to create tag',
        description: error.message,
        variant: 'destructive',
      });
      setIsCreating(false);
    },
  });

  const selectedTags = tags.filter((tag) => value.includes(tag.id));

  const toggleTag = (tagId: string) => {
    if (value.includes(tagId)) {
      onChange(value.filter((id) => id !== tagId));
    } else {
      onChange([...value, tagId]);
    }
  };

  const removeTag = (tagId: string) => {
    onChange(value.filter((id) => id !== tagId));
  };

  const handleCreateTag = () => {
    if (!searchValue.trim()) return;
    setIsCreating(true);
    createTagMutation.mutate(searchValue.trim());
  };

  const filteredTags = tags.filter((tag) =>
    tag.name.toLowerCase().includes(searchValue.toLowerCase())
  );

  const showCreateOption = searchValue.trim() && 
    !tags.some((tag) => tag.name.toLowerCase() === searchValue.toLowerCase());

  return (
    <div className={cn('space-y-2', className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
          >
            {value.length > 0 ? `${value.length} tag(s) selected` : 'Select tags...'}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0 bg-popover border" align="start">
          <Command>
            <CommandInput 
              placeholder="Search or create tag..." 
              value={searchValue}
              onValueChange={setSearchValue}
            />
            <CommandList>
              {filteredTags.length === 0 && !showCreateOption && (
                <CommandEmpty>No tags found.</CommandEmpty>
              )}
              
              {/* Create New Tag Option */}
              {showCreateOption && (
                <CommandGroup heading="Create New">
                  <CommandItem
                    onSelect={handleCreateTag}
                    className="cursor-pointer"
                    disabled={isCreating}
                  >
                    {isCreating ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="mr-2 h-4 w-4 text-primary" />
                    )}
                    <span>Create "{searchValue}"</span>
                  </CommandItem>
                </CommandGroup>
              )}

              {filteredTags.length > 0 && (
                <CommandGroup heading="Existing Tags">
                  {filteredTags.map((tag) => (
                    <CommandItem
                      key={tag.id}
                      value={tag.name}
                      onSelect={() => toggleTag(tag.id)}
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4',
                          value.includes(tag.id) ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                      {tag.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selectedTags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedTags.map((tag) => (
            <Badge key={tag.id} variant="secondary" className="gap-1">
              {tag.name}
              <button
                type="button"
                onClick={() => removeTag(tag.id)}
                className="ml-1 rounded-full hover:bg-muted-foreground/20"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
