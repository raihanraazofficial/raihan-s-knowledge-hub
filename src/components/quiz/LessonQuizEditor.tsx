import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Plus, Trash2, Save, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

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

export function LessonQuizEditor({ lessonId }: LessonQuizEditorProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [hasChanges, setHasChanges] = useState(false);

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
      // Delete removed questions
      const savedIds = savedQuestions?.map(q => q.id) || [];
      const currentIds = questions.filter(q => !q.id.startsWith('new-')).map(q => q.id);
      const deletedIds = savedIds.filter(id => !currentIds.includes(id));

      for (const id of deletedIds) {
        await supabase.from('quiz_questions').delete().eq('id', id);
      }

      // Upsert questions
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
      {questions.length === 0 ? (
        <div className="text-center py-6 text-muted-foreground border rounded-lg border-dashed">
          No quiz questions yet. Add your first question.
        </div>
      ) : (
        questions.map((q, qIndex) => (
          <Card key={q.id} className="border-border/50">
            <CardContent className="pt-4 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <Label>Question {qIndex + 1}</Label>
                  <Textarea
                    value={q.question}
                    onChange={(e) => updateQuestion(qIndex, 'question', e.target.value)}
                    placeholder="Enter your question..."
                    rows={2}
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteQuestion(qIndex)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-2">
                <Label>Options (select correct answer)</Label>
                <RadioGroup
                  value={String(q.correct_answer)}
                  onValueChange={(val) => updateQuestion(qIndex, 'correct_answer', parseInt(val))}
                  className="space-y-2"
                >
                  {q.options.map((option, oIndex) => (
                    <div key={oIndex} className="flex items-center gap-3">
                      <RadioGroupItem value={String(oIndex)} id={`q${qIndex}-o${oIndex}`} />
                      <Input
                        value={option}
                        onChange={(e) => updateOption(qIndex, oIndex, e.target.value)}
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
                  value={q.explanation || ''}
                  onChange={(e) => updateQuestion(qIndex, 'explanation', e.target.value || null)}
                  placeholder="Optional explanation..."
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>
        ))
      )}

      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={addQuestion}>
          <Plus className="h-4 w-4 mr-2" />
          Add Question
        </Button>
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
    </div>
  );
}
