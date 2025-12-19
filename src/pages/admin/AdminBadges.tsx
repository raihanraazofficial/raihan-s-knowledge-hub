import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import {
  Award,
  Plus,
  Edit,
  Trash2,
  Users,
  Trophy,
  Star,
  BookOpen,
  CheckCircle,
  Flame,
  Zap,
  GraduationCap,
  Medal,
  Brain,
  UserCheck,
  Footprints,
} from 'lucide-react';

interface BadgeForm {
  id?: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  category: string;
  requirement_type: string;
  requirement_value: number;
  points_value: number;
  is_active: boolean;
}

const ICONS = [
  { value: 'trophy', label: 'Trophy', icon: Trophy },
  { value: 'star', label: 'Star', icon: Star },
  { value: 'award', label: 'Award', icon: Award },
  { value: 'medal', label: 'Medal', icon: Medal },
  { value: 'book-open', label: 'Book Open', icon: BookOpen },
  { value: 'check-circle', label: 'Check Circle', icon: CheckCircle },
  { value: 'flame', label: 'Flame', icon: Flame },
  { value: 'zap', label: 'Zap', icon: Zap },
  { value: 'graduation-cap', label: 'Graduation Cap', icon: GraduationCap },
  { value: 'brain', label: 'Brain', icon: Brain },
  { value: 'user-check', label: 'User Check', icon: UserCheck },
  { value: 'footprints', label: 'Footprints', icon: Footprints },
];

const REQUIREMENT_TYPES = [
  { value: 'lessons_completed', label: 'Lessons Completed' },
  { value: 'courses_completed', label: 'Courses Completed' },
  { value: 'quizzes_passed', label: 'Quizzes Passed' },
  { value: 'streak_days', label: 'Streak Days' },
  { value: 'profile_complete', label: 'Profile Complete' },
];

const CATEGORIES = [
  { value: 'achievement', label: 'Achievement' },
  { value: 'streak', label: 'Streak' },
  { value: 'profile', label: 'Profile' },
  { value: 'special', label: 'Special' },
];

const COLORS = [
  '#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444',
  '#ec4899', '#22c55e', '#f97316', '#eab308', '#6366f1',
];

const getIconComponent = (iconName: string) => {
  const found = ICONS.find(i => i.value === iconName);
  return found ? found.icon : Award;
};

const defaultBadge: BadgeForm = {
  name: '',
  description: '',
  icon: 'trophy',
  color: '#10b981',
  category: 'achievement',
  requirement_type: 'lessons_completed',
  requirement_value: 1,
  points_value: 10,
  is_active: true,
};

export default function AdminBadges() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBadge, setEditingBadge] = useState<BadgeForm | null>(null);
  const [form, setForm] = useState<BadgeForm>(defaultBadge);

  const { data: badges, isLoading } = useQuery({
    queryKey: ['admin-badges'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('badges')
        .select('*')
        .order('category', { ascending: true })
        .order('requirement_value', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const { data: badgeStats } = useQuery({
    queryKey: ['badge-stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_badges')
        .select('badge_id');
      if (error) throw error;

      const counts: Record<string, number> = {};
      data?.forEach(ub => {
        counts[ub.badge_id] = (counts[ub.badge_id] || 0) + 1;
      });
      return counts;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (badge: BadgeForm) => {
      if (badge.id) {
        const { error } = await supabase
          .from('badges')
          .update({
            name: badge.name,
            description: badge.description,
            icon: badge.icon,
            color: badge.color,
            category: badge.category,
            requirement_type: badge.requirement_type,
            requirement_value: badge.requirement_value,
            points_value: badge.points_value,
            is_active: badge.is_active,
          })
          .eq('id', badge.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('badges').insert({
          name: badge.name,
          description: badge.description,
          icon: badge.icon,
          color: badge.color,
          category: badge.category,
          requirement_type: badge.requirement_type,
          requirement_value: badge.requirement_value,
          points_value: badge.points_value,
          is_active: badge.is_active,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-badges'] });
      setIsDialogOpen(false);
      setEditingBadge(null);
      setForm(defaultBadge);
      toast({ title: 'Badge saved successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Error saving badge', description: error.message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('badges').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-badges'] });
      toast({ title: 'Badge deleted' });
    },
    onError: (error: any) => {
      toast({ title: 'Error deleting badge', description: error.message, variant: 'destructive' });
    },
  });

  const openEditDialog = (badge: any) => {
    setEditingBadge(badge);
    setForm({
      id: badge.id,
      name: badge.name,
      description: badge.description || '',
      icon: badge.icon,
      color: badge.color,
      category: badge.category,
      requirement_type: badge.requirement_type,
      requirement_value: badge.requirement_value,
      points_value: badge.points_value,
      is_active: badge.is_active,
    });
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingBadge(null);
    setForm(defaultBadge);
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(form);
  };

  const totalEarned = Object.values(badgeStats || {}).reduce((a, b) => a + b, 0);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Badge Management</h1>
          <p className="text-muted-foreground">Create and manage achievement badges</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Add Badge
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingBadge ? 'Edit Badge' : 'Create New Badge'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Icon</Label>
                  <Select value={form.icon} onValueChange={v => setForm({ ...form, icon: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ICONS.map(icon => (
                        <SelectItem key={icon.value} value={icon.value}>
                          <div className="flex items-center gap-2">
                            <icon.icon className="h-4 w-4" />
                            {icon.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Color</Label>
                  <div className="flex gap-1 flex-wrap">
                    {COLORS.map(color => (
                      <button
                        key={color}
                        type="button"
                        className={`w-6 h-6 rounded-full border-2 ${form.color === color ? 'border-foreground' : 'border-transparent'}`}
                        style={{ backgroundColor: color }}
                        onClick={() => setForm({ ...form, color })}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={form.category} onValueChange={v => setForm({ ...form, category: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map(cat => (
                        <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Points Value</Label>
                  <Input
                    type="number"
                    value={form.points_value}
                    onChange={e => setForm({ ...form, points_value: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Requirement Type</Label>
                  <Select value={form.requirement_type} onValueChange={v => setForm({ ...form, requirement_type: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {REQUIREMENT_TYPES.map(req => (
                        <SelectItem key={req.value} value={req.value}>{req.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Requirement Value</Label>
                  <Input
                    type="number"
                    value={form.requirement_value}
                    onChange={e => setForm({ ...form, requirement_value: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <Label>Active</Label>
                <Switch
                  checked={form.is_active}
                  onCheckedChange={v => setForm({ ...form, is_active: v })}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? 'Saving...' : 'Save Badge'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-primary/10">
                <Award className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{badges?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Total Badges</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-emerald-500/10">
                <CheckCircle className="h-6 w-6 text-emerald-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{badges?.filter(b => b.is_active).length || 0}</p>
                <p className="text-sm text-muted-foreground">Active Badges</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-amber-500/10">
                <Trophy className="h-6 w-6 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalEarned}</p>
                <p className="text-sm text-muted-foreground">Total Earned</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-full bg-purple-500/10">
                <Users className="h-6 w-6 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {new Set(Object.keys(badgeStats || {})).size}
                </p>
                <p className="text-sm text-muted-foreground">Badges With Holders</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Badges Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Badges</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Badge</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Requirement</TableHead>
                <TableHead>Points</TableHead>
                <TableHead>Earned By</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {badges?.map(badge => {
                const IconComp = getIconComponent(badge.icon);
                const reqType = REQUIREMENT_TYPES.find(r => r.value === badge.requirement_type);
                return (
                  <TableRow key={badge.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div
                          className="p-2 rounded-full"
                          style={{ backgroundColor: `${badge.color}20` }}
                        >
                          <IconComp className="h-5 w-5" style={{ color: badge.color }} />
                        </div>
                        <div>
                          <p className="font-medium">{badge.name}</p>
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {badge.description}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{badge.category}</Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">
                        {reqType?.label} ≥ {badge.requirement_value}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">{badge.points_value}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span>{badgeStats?.[badge.id] || 0}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={badge.is_active ? 'default' : 'secondary'}>
                        {badge.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(badge)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            if (confirm('Delete this badge?')) {
                              deleteMutation.mutate(badge.id);
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
