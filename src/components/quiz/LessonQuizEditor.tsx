import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Plus, Trash2, Save, Loader2, GripVertical, Download, Upload, Eye } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { QuizPlayer } from './QuizPlayer';

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_answer: number;
  explanation: string | null;
  order_index: number;
}

interface LessonQuizEditorProps {
  lessonId: string;
}

interface SortableQuestionCardProps {
  question: QuizQuestion;
  index: number;
  onUpdate: (index: number, field: keyof QuizQuestion, value: any) => void;
  onUpdateOption: (questionIndex: number, optionIndex: number, value: string) => void;
  onDelete: (index: number) => void;
}

function SortableQuestionCard({ question, index, onUpdate, onUpdateOption, onDelete }: SortableQuestionCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: question.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <Card ref={setNodeRef} style={style} className="border-border/50">
      <CardContent className="pt-4 space-y-4">
        <div className="flex items-start gap-2">
          <button
            type="button"
            className="mt-1 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-5 w-5" />
          </button>
          <div className="flex-1 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 space-y-2">
                <Label>Question {index + 1}</Label>
                <Textarea
                  value={question.question}
                  onChange={(e) => onUpdate(index, 'question', e.target.value)}
                  placeholder="Enter your question..."
                  rows={2}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onDelete(index)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-2">
              <Label>Options (select correct answer)</Label>
              <RadioGroup
                value={String(question.correct_answer)}
                onValueChange={(val) => onUpdate(index, 'correct_answer', parseInt(val))}
                className="space-y-2"
              >
                {question.options.map((option, oIndex) => (
                  <div key={oIndex} className="flex items-center gap-3">
                    <RadioGroupItem value={String(oIndex)} id={`q${index}-o${oIndex}`} />
                    <Input
                      value={option}
                      onChange={(e) => onUpdateOption(index, oIndex, e.target.value)}
                      placeholder={`Option ${oIndex + 1}`}
                      className="flex-1"
                    />
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label>Explanation (shown after answering)</Label>
              <Textarea
                value={question.explanation || ''}
                onChange={(e) => onUpdate(index, 'explanation', e.target.value || null)}
                placeholder="Optional explanation..."
                rows={2}
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function LessonQuizEditor({ lessonId }: LessonQuizEditorProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const { data: savedQuestions, isLoading } = useQuery({
    queryKey: ['quiz-questions', lessonId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quiz_questions')
        .select('*')
        .eq('lesson_id', lessonId)
        .order('order_index');
      if (error) throw error;
      return data.map(q => ({
        id: q.id,
        question: q.question,
        options: Array.isArray(q.options) ? q.options as string[] : [],
        correct_answer: q.correct_answer,
        explanation: q.explanation,
        order_index: q.order_index || 0,
      }));
    },
  });

  useEffect(() => {
    if (savedQuestions) {
      setQuestions(savedQuestions);
      setHasChanges(false);
    }
  }, [savedQuestions]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const savedIds = savedQuestions?.map(q => q.id) || [];
      const currentIds = questions.filter(q => !q.id.startsWith('new-')).map(q => q.id);
      const deletedIds = savedIds.filter(id => !currentIds.includes(id));

      for (const id of deletedIds) {
        await supabase.from('quiz_questions').delete().eq('id', id);
      }

      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        const questionData = {
          lesson_id: lessonId,
          question: q.question,
          options: q.options,
          correct_answer: q.correct_answer,
          explanation: q.explanation,
          order_index: i,
        };

        if (q.id.startsWith('new-')) {
          await supabase.from('quiz_questions').insert([questionData]);
        } else {
          await supabase.from('quiz_questions').update(questionData).eq('id', q.id);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quiz-questions', lessonId] });
      toast({ title: 'Quiz questions saved' });
      setHasChanges(false);
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to save questions',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = questions.findIndex(q => q.id === active.id);
      const newIndex = questions.findIndex(q => q.id === over.id);
      setQuestions(arrayMove(questions, oldIndex, newIndex));
      setHasChanges(true);
    }
  };

  const addQuestion = () => {
    const newQuestion: QuizQuestion = {
      id: `new-${Date.now()}`,
      question: '',
      options: ['', '', '', ''],
      correct_answer: 0,
      explanation: null,
      order_index: questions.length,
    };
    setQuestions([...questions, newQuestion]);
    setHasChanges(true);
  };

  const updateQuestion = (index: number, field: keyof QuizQuestion, value: any) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], [field]: value };
    setQuestions(updated);
    setHasChanges(true);
  };

  const updateOption = (questionIndex: number, optionIndex: number, value: string) => {
    const updated = [...questions];
    const options = [...updated[questionIndex].options];
    options[optionIndex] = value;
    updated[questionIndex] = { ...updated[questionIndex], options };
    setQuestions(updated);
    setHasChanges(true);
  };

  const deleteQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
    setHasChanges(true);
  };

  // Export functions
  const exportAsJSON = () => {
    const exportData = questions.map(q => ({
      question: q.question,
      options: q.options,
      correct_answer: q.correct_answer,
      explanation: q.explanation,
    }));
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quiz-questions-${lessonId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Exported as JSON' });
  };

  const exportAsCSV = () => {
    const headers = ['Question', 'Option 1', 'Option 2', 'Option 3', 'Option 4', 'Correct Answer (1-4)', 'Explanation'];
    const rows = questions.map(q => [
      `"${q.question.replace(/"/g, '""')}"`,
      ...q.options.map(o => `"${o.replace(/"/g, '""')}"`),
      q.correct_answer + 1,
      `"${(q.explanation || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quiz-questions-${lessonId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Exported as CSV' });
  };

  // Import functions
  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      
      try {
        if (file.name.endsWith('.json')) {
          const imported = JSON.parse(content);
          const newQuestions: QuizQuestion[] = imported.map((q: any, i: number) => ({
            id: `new-${Date.now()}-${i}`,
            question: q.question || '',
            options: Array.isArray(q.options) ? q.options : ['', '', '', ''],
            correct_answer: typeof q.correct_answer === 'number' ? q.correct_answer : 0,
            explanation: q.explanation || null,
            order_index: questions.length + i,
          }));
          setQuestions([...questions, ...newQuestions]);
          setHasChanges(true);
          toast({ title: `Imported ${newQuestions.length} questions from JSON` });
        } else if (file.name.endsWith('.csv')) {
          const lines = content.split('\n').filter(l => l.trim());
          const dataLines = lines.slice(1); // Skip header
          const newQuestions: QuizQuestion[] = dataLines.map((line, i) => {
            const cols = parseCSVLine(line);
            return {
              id: `new-${Date.now()}-${i}`,
              question: cols[0] || '',
              options: [cols[1] || '', cols[2] || '', cols[3] || '', cols[4] || ''],
              correct_answer: Math.max(0, (parseInt(cols[5]) || 1) - 1),
              explanation: cols[6] || null,
              order_index: questions.length + i,
            };
          });
          setQuestions([...questions, ...newQuestions]);
          setHasChanges(true);
          toast({ title: `Imported ${newQuestions.length} questions from CSV` });
        }
      } catch (err) {
        toast({ title: 'Failed to parse file', variant: 'destructive' });
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current);
    return result;
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={addQuestion}>
          <Plus className="h-4 w-4 mr-2" />
          Add Question
        </Button>

        {questions.length > 0 && (
          <>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={exportAsJSON}>Export as JSON</DropdownMenuItem>
                <DropdownMenuItem onClick={exportAsCSV}>Export as CSV</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button type="button" variant="outline" onClick={() => setShowPreview(true)}>
              <Eye className="h-4 w-4 mr-2" />
              Preview Quiz
            </Button>
          </>
        )}

        <label>
          <Button type="button" variant="outline" asChild>
            <span>
              <Upload className="h-4 w-4 mr-2" />
              Import
            </span>
          </Button>
          <input
            type="file"
            accept=".json,.csv"
            onChange={handleFileImport}
            className="hidden"
          />
        </label>

        {hasChanges && (
          <Button
            type="button"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
          >
            {saveMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Questions
              </>
            )}
          </Button>
        )}
      </div>

      {/* Questions List */}
      {questions.length === 0 ? (
        <div className="text-center py-6 text-muted-foreground border rounded-lg border-dashed">
          No quiz questions yet. Add your first question or import from a file.
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={questions.map(q => q.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-4">
              {questions.map((q, qIndex) => (
                <SortableQuestionCard
                  key={q.id}
                  question={q}
                  index={qIndex}
                  onUpdate={updateQuestion}
                  onUpdateOption={updateOption}
                  onDelete={deleteQuestion}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Preview Dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Quiz Preview</DialogTitle>
          </DialogHeader>
          <QuizPlayer
            lessonId={lessonId}
            questions={questions.map(q => ({
              id: q.id,
              question: q.question,
              options: q.options,
              correct_answer: q.correct_answer,
              explanation: q.explanation,
            }))}
            isPreview
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
