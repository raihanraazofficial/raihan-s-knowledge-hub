import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { QuizPlayer } from './QuizPlayer';
import { Badge } from '@/components/ui/badge';

export type QuestionType = 'multiple_choice' | 'multiple_select' | 'true_false' | 'fill_blank';

export interface QuizQuestion {
  id: string;
  question: string;
  question_type: QuestionType;
  options: string[];
  correct_answer: number;
  correct_answers: number[] | null;
  fill_blank_answer: string | null;
  case_sensitive: boolean;
  explanation: string | null;
  order_index: number;
}

interface LessonQuizEditorProps {
  lessonId: string;
}

const questionTypeLabels: Record<QuestionType, string> = {
  multiple_choice: 'Multiple Choice',
  multiple_select: 'Multiple Select',
  true_false: 'True/False',
  fill_blank: 'Fill in the Blank',
};

interface SortableQuestionCardProps {
  question: QuizQuestion;
  index: number;
  onUpdate: (index: number, field: keyof QuizQuestion, value: any) => void;
  onUpdateOption: (questionIndex: number, optionIndex: number, value: string) => void;
  onToggleCorrectAnswer: (questionIndex: number, optionIndex: number) => void;
  onDelete: (index: number) => void;
}

function SortableQuestionCard({ 
  question, 
  index, 
  onUpdate, 
  onUpdateOption, 
  onToggleCorrectAnswer,
  onDelete 
}: SortableQuestionCardProps) {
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

  const handleTypeChange = (newType: QuestionType) => {
    onUpdate(index, 'question_type', newType);
    
    // Reset options based on type
    if (newType === 'true_false') {
      onUpdate(index, 'options', ['True', 'False']);
      onUpdate(index, 'correct_answer', 0);
      onUpdate(index, 'correct_answers', null);
      onUpdate(index, 'fill_blank_answer', null);
    } else if (newType === 'fill_blank') {
      onUpdate(index, 'options', []);
      onUpdate(index, 'correct_answer', 0);
      onUpdate(index, 'correct_answers', null);
    } else if (newType === 'multiple_select') {
      if (question.options.length < 2) {
        onUpdate(index, 'options', ['', '', '', '']);
      }
      onUpdate(index, 'correct_answers', []);
      onUpdate(index, 'fill_blank_answer', null);
    } else {
      if (question.options.length < 2) {
        onUpdate(index, 'options', ['', '', '', '']);
      }
      onUpdate(index, 'correct_answers', null);
      onUpdate(index, 'fill_blank_answer', null);
    }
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
                <div className="flex items-center gap-2">
                  <Label>Question {index + 1}</Label>
                  <Badge variant="secondary" className="text-xs">
                    {questionTypeLabels[question.question_type]}
                  </Badge>
                </div>
                <Textarea
                  value={question.question}
                  onChange={(e) => onUpdate(index, 'question', e.target.value)}
                  placeholder="Enter your question..."
                  rows={2}
                />
              </div>
              <div className="flex items-center gap-2">
                <Select 
                  value={question.question_type} 
                  onValueChange={(val) => handleTypeChange(val as QuestionType)}
                >
                  <SelectTrigger className="w-[160px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="multiple_choice">Multiple Choice</SelectItem>
                    <SelectItem value="multiple_select">Multiple Select</SelectItem>
                    <SelectItem value="true_false">True/False</SelectItem>
                    <SelectItem value="fill_blank">Fill in Blank</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onDelete(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Multiple Choice Options */}
            {question.question_type === 'multiple_choice' && (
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
            )}

            {/* Multiple Select Options */}
            {question.question_type === 'multiple_select' && (
              <div className="space-y-2">
                <Label>Options (check all correct answers)</Label>
                <div className="space-y-2">
                  {question.options.map((option, oIndex) => (
                    <div key={oIndex} className="flex items-center gap-3">
                      <Checkbox
                        checked={question.correct_answers?.includes(oIndex) || false}
                        onCheckedChange={() => onToggleCorrectAnswer(index, oIndex)}
                        id={`q${index}-ms${oIndex}`}
                      />
                      <Input
                        value={option}
                        onChange={(e) => onUpdateOption(index, oIndex, e.target.value)}
                        placeholder={`Option ${oIndex + 1}`}
                        className="flex-1"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* True/False Options */}
            {question.question_type === 'true_false' && (
              <div className="space-y-2">
                <Label>Correct Answer</Label>
                <RadioGroup
                  value={String(question.correct_answer)}
                  onValueChange={(val) => onUpdate(index, 'correct_answer', parseInt(val))}
                  className="flex gap-4"
                >
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="0" id={`q${index}-true`} />
                    <Label htmlFor={`q${index}-true`}>True</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="1" id={`q${index}-false`} />
                    <Label htmlFor={`q${index}-false`}>False</Label>
                  </div>
                </RadioGroup>
              </div>
            )}

            {/* Fill in the Blank */}
            {question.question_type === 'fill_blank' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Correct Answer</Label>
                  <Input
                    value={question.fill_blank_answer || ''}
                    onChange={(e) => onUpdate(index, 'fill_blank_answer', e.target.value)}
                    placeholder="Enter the correct answer..."
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={question.case_sensitive}
                    onCheckedChange={(checked) => onUpdate(index, 'case_sensitive', checked)}
                    id={`q${index}-case`}
                  />
                  <Label htmlFor={`q${index}-case`}>Case sensitive</Label>
                </div>
              </div>
            )}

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
        question_type: (q.question_type || 'multiple_choice') as QuestionType,
        options: Array.isArray(q.options) ? q.options as string[] : [],
        correct_answer: q.correct_answer,
        correct_answers: (q as any).correct_answers || null,
        fill_blank_answer: (q as any).fill_blank_answer || null,
        case_sensitive: (q as any).case_sensitive || false,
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
          question_type: q.question_type,
          options: q.options,
          correct_answer: q.correct_answer,
          correct_answers: q.correct_answers,
          fill_blank_answer: q.fill_blank_answer,
          case_sensitive: q.case_sensitive,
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

  const addQuestion = (type: QuestionType = 'multiple_choice') => {
    const baseQuestion = {
      id: `new-${Date.now()}`,
      question: '',
      question_type: type,
      correct_answer: 0,
      correct_answers: null,
      fill_blank_answer: null,
      case_sensitive: false,
      explanation: null,
      order_index: questions.length,
    };

    let newQuestion: QuizQuestion;
    
    if (type === 'true_false') {
      newQuestion = { ...baseQuestion, options: ['True', 'False'] };
    } else if (type === 'fill_blank') {
      newQuestion = { ...baseQuestion, options: [] };
    } else if (type === 'multiple_select') {
      newQuestion = { ...baseQuestion, options: ['', '', '', ''], correct_answers: [] };
    } else {
      newQuestion = { ...baseQuestion, options: ['', '', '', ''] };
    }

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

  const toggleCorrectAnswer = (questionIndex: number, optionIndex: number) => {
    const updated = [...questions];
    const currentAnswers = updated[questionIndex].correct_answers || [];
    const newAnswers = currentAnswers.includes(optionIndex)
      ? currentAnswers.filter(i => i !== optionIndex)
      : [...currentAnswers, optionIndex];
    updated[questionIndex] = { ...updated[questionIndex], correct_answers: newAnswers };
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
      question_type: q.question_type,
      options: q.options,
      correct_answer: q.correct_answer,
      correct_answers: q.correct_answers,
      fill_blank_answer: q.fill_blank_answer,
      case_sensitive: q.case_sensitive,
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
    const headers = ['Question', 'Type', 'Option 1', 'Option 2', 'Option 3', 'Option 4', 'Correct Answer', 'Fill Blank Answer', 'Case Sensitive', 'Explanation'];
    const rows = questions.map(q => [
      `"${q.question.replace(/"/g, '""')}"`,
      q.question_type,
      ...q.options.slice(0, 4).map(o => `"${(o || '').replace(/"/g, '""')}"`),
      ...(q.options.length < 4 ? Array(4 - q.options.length).fill('""') : []),
      q.question_type === 'multiple_select' ? (q.correct_answers || []).map(i => i + 1).join(';') : q.correct_answer + 1,
      `"${(q.fill_blank_answer || '').replace(/"/g, '""')}"`,
      q.case_sensitive ? 'yes' : 'no',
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
            question_type: q.question_type || 'multiple_choice',
            options: Array.isArray(q.options) ? q.options : ['', '', '', ''],
            correct_answer: typeof q.correct_answer === 'number' ? q.correct_answer : 0,
            correct_answers: q.correct_answers || null,
            fill_blank_answer: q.fill_blank_answer || null,
            case_sensitive: q.case_sensitive || false,
            explanation: q.explanation || null,
            order_index: questions.length + i,
          }));
          setQuestions([...questions, ...newQuestions]);
          setHasChanges(true);
          toast({ title: `Imported ${newQuestions.length} questions from JSON` });
        }
      } catch (err) {
        toast({ title: 'Failed to parse file', variant: 'destructive' });
      }
    };
    reader.readAsText(file);
    event.target.value = '';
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
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              Add Question
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => addQuestion('multiple_choice')}>
              Multiple Choice
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => addQuestion('multiple_select')}>
              Multiple Select
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => addQuestion('true_false')}>
              True/False
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => addQuestion('fill_blank')}>
              Fill in the Blank
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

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
                  onToggleCorrectAnswer={toggleCorrectAnswer}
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
              question_type: q.question_type,
              options: q.options,
              correct_answer: q.correct_answer,
              correct_answers: q.correct_answers,
              fill_blank_answer: q.fill_blank_answer,
              case_sensitive: q.case_sensitive,
              explanation: q.explanation,
            }))}
            isPreview
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
