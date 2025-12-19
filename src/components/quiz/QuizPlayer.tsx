import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle, XCircle, ChevronRight, RotateCcw, Trophy } from 'lucide-react';

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correct_answer: number;
  explanation: string | null;
}

interface QuizPlayerProps {
  lessonId: string;
  userId?: string;
  questions: QuizQuestion[];
  passingScore?: number;
  onComplete?: (passed: boolean, score: number) => void;
  isPreview?: boolean;
}

export function QuizPlayer({ 
  lessonId, 
  userId, 
  questions, 
  passingScore = 70,
  onComplete,
  isPreview = false,
}: QuizPlayerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showResults, setShowResults] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const currentQuestion = questions[currentIndex];
  const progress = ((currentIndex + 1) / questions.length) * 100;

  const submitMutation = useMutation({
    mutationFn: async () => {
      let correctCount = 0;
      const answerDetails: { questionId: string; selected: number; correct: boolean }[] = [];

      questions.forEach((q) => {
        const selected = answers[q.id];
        const correct = selected === q.correct_answer;
        if (correct) correctCount++;
        answerDetails.push({ questionId: q.id, selected, correct });
      });

      const score = Math.round((correctCount / questions.length) * 100);
      const passed = score >= passingScore;

      // Only save to database if not in preview mode and has userId
      if (!isPreview && userId) {
        const { error } = await supabase.from('quiz_attempts').insert({
          user_id: userId,
          lesson_id: lessonId,
          score,
          total_questions: questions.length,
          passed,
          answers: answerDetails,
        });

        if (error) throw error;
      }

      return { score, passed, correctCount };
    },
    onSuccess: ({ score, passed }) => {
      setShowResults(true);
      if (!isPreview) {
        queryClient.invalidateQueries({ queryKey: ['quiz-attempts'] });
      }
      onComplete?.(passed, score);
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to submit quiz',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleAnswer = (value: string) => {
    setAnswers({ ...answers, [currentQuestion.id]: parseInt(value) });
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setShowExplanation(false);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setShowExplanation(false);
    }
  };

  const handleSubmit = () => {
    submitMutation.mutate();
  };

  const handleRetry = () => {
    setAnswers({});
    setCurrentIndex(0);
    setShowResults(false);
    setShowExplanation(false);
  };

  if (showResults) {
    const correctCount = questions.filter(q => answers[q.id] === q.correct_answer).length;
    const score = Math.round((correctCount / questions.length) * 100);
    const passed = score >= passingScore;

    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader className="text-center">
          <div className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-4 ${
            passed ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'
          }`}>
            {passed ? <Trophy className="h-10 w-10" /> : <XCircle className="h-10 w-10" />}
          </div>
          <CardTitle className="text-2xl">
            {passed ? 'Congratulations! You Passed!' : 'Quiz Not Passed'}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <div className="text-4xl font-bold">{score}%</div>
          <p className="text-muted-foreground">
            You answered {correctCount} out of {questions.length} questions correctly.
          </p>
          <Badge variant={passed ? 'default' : 'destructive'} className="text-lg px-4 py-1">
            {passed ? 'PASSED' : `Need ${passingScore}% to pass`}
          </Badge>
          
          <div className="pt-6 space-y-3">
            {questions.map((q, idx) => {
              const isCorrect = answers[q.id] === q.correct_answer;
              return (
                <div key={q.id} className={`flex items-center gap-3 p-3 rounded-lg text-left ${
                  isCorrect ? 'bg-emerald-50 dark:bg-emerald-950/30' : 'bg-red-50 dark:bg-red-950/30'
                }`}>
                  {isCorrect ? (
                    <CheckCircle className="h-5 w-5 text-emerald-500 flex-shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                  )}
                  <span className="text-sm">Q{idx + 1}: {q.question.substring(0, 50)}...</span>
                </div>
              );
            })}
          </div>
        </CardContent>
        <CardFooter className="justify-center">
          <Button onClick={handleRetry} variant="outline">
            <RotateCcw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between mb-2">
          <Badge variant="secondary">Question {currentIndex + 1} of {questions.length}</Badge>
          <span className="text-sm text-muted-foreground">{Math.round(progress)}% complete</span>
        </div>
        <Progress value={progress} className="h-2" />
        <CardTitle className="text-xl mt-4">{currentQuestion?.question}</CardTitle>
      </CardHeader>
      <CardContent>
        <RadioGroup
          value={answers[currentQuestion?.id]?.toString()}
          onValueChange={handleAnswer}
          className="space-y-3"
        >
          {currentQuestion?.options.map((option, idx) => (
            <div
              key={idx}
              className={`flex items-center space-x-3 p-4 rounded-lg border transition-colors cursor-pointer ${
                answers[currentQuestion?.id] === idx
                  ? 'border-primary bg-primary/5'
                  : 'hover:bg-muted/50'
              }`}
            >
              <RadioGroupItem value={idx.toString()} id={`option-${idx}`} />
              <Label htmlFor={`option-${idx}`} className="flex-1 cursor-pointer">
                {option}
              </Label>
            </div>
          ))}
        </RadioGroup>

        {showExplanation && currentQuestion?.explanation && (
          <div className="mt-4 p-4 bg-muted rounded-lg">
            <p className="text-sm font-medium mb-1">Explanation:</p>
            <p className="text-sm text-muted-foreground">{currentQuestion.explanation}</p>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button
          variant="outline"
          onClick={handlePrevious}
          disabled={currentIndex === 0}
        >
          Previous
        </Button>
        
        <div className="flex gap-2">
          {currentQuestion?.explanation && (
            <Button
              variant="ghost"
              onClick={() => setShowExplanation(!showExplanation)}
            >
              {showExplanation ? 'Hide' : 'Show'} Hint
            </Button>
          )}

          {currentIndex < questions.length - 1 ? (
            <Button
              onClick={handleNext}
              disabled={answers[currentQuestion?.id] === undefined}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={Object.keys(answers).length < questions.length || submitMutation.isPending}
            >
              Submit Quiz
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}
