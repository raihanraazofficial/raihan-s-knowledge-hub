import { useState, useEffect, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle, XCircle, ChevronRight, RotateCcw, Trophy, Clock, AlertTriangle } from 'lucide-react';

export type QuestionType = 'multiple_choice' | 'multiple_select' | 'true_false' | 'fill_blank';

interface QuizQuestion {
  id: string;
  question: string;
  question_type?: QuestionType;
  options: string[];
  correct_answer: number;
  correct_answers?: number[] | null;
  fill_blank_answer?: string | null;
  case_sensitive?: boolean;
  explanation: string | null;
}

interface QuizPlayerProps {
  lessonId: string;
  userId?: string;
  questions: QuizQuestion[];
  passingScore?: number;
  timeLimitMinutes?: number | null;
  onComplete?: (passed: boolean, score: number) => void;
  isPreview?: boolean;
}

type AnswerValue = number | number[] | string;

export function QuizPlayer({ 
  lessonId, 
  userId, 
  questions, 
  passingScore = 70,
  timeLimitMinutes,
  onComplete,
  isPreview = false,
}: QuizPlayerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [showResults, setShowResults] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(
    timeLimitMinutes ? timeLimitMinutes * 60 : null
  );
  const [isTimeUp, setIsTimeUp] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const currentQuestion = questions[currentIndex];
  const questionType = currentQuestion?.question_type || 'multiple_choice';
  const progress = ((currentIndex + 1) / questions.length) * 100;

  // Timer effect
  useEffect(() => {
    if (timeRemaining === null || showResults || isPreview) return;

    if (timeRemaining <= 0) {
      setIsTimeUp(true);
      toast({
        title: "Time's up!",
        description: "Your quiz has been auto-submitted.",
        variant: "destructive",
      });
      submitMutation.mutate();
      return;
    }

    const timer = setInterval(() => {
      setTimeRemaining(prev => (prev !== null ? prev - 1 : null));
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining, showResults, isPreview]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimeColor = (): string => {
    if (timeRemaining === null) return 'text-muted-foreground';
    if (timeRemaining <= 60) return 'text-destructive';
    if (timeRemaining <= 180) return 'text-amber-500';
    return 'text-muted-foreground';
  };

  const isAnswerCorrect = (question: QuizQuestion, answer: AnswerValue): boolean => {
    const type = question.question_type || 'multiple_choice';
    
    if (type === 'fill_blank') {
      const userAnswer = (answer as string).trim();
      const correctAnswer = (question.fill_blank_answer || '').trim();
      return question.case_sensitive 
        ? userAnswer === correctAnswer
        : userAnswer.toLowerCase() === correctAnswer.toLowerCase();
    }
    
    if (type === 'multiple_select') {
      const userAnswers = (answer as number[]).sort();
      const correctAnswers = (question.correct_answers || []).sort();
      return JSON.stringify(userAnswers) === JSON.stringify(correctAnswers);
    }
    
    // multiple_choice or true_false
    return answer === question.correct_answer;
  };

  const submitMutation = useMutation({
    mutationFn: async () => {
      let correctCount = 0;
      const answerDetails: { questionId: string; selected: AnswerValue; correct: boolean }[] = [];

      questions.forEach((q) => {
        const selected = answers[q.id];
        const correct = isAnswerCorrect(q, selected);
        if (correct) correctCount++;
        answerDetails.push({ questionId: q.id, selected, correct });
      });

      const score = Math.round((correctCount / questions.length) * 100);
      const passed = score >= passingScore;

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

  const handleSingleAnswer = (value: string) => {
    setAnswers({ ...answers, [currentQuestion.id]: parseInt(value) });
  };

  const handleMultipleAnswer = (optionIndex: number, checked: boolean) => {
    const currentAnswers = (answers[currentQuestion.id] as number[]) || [];
    const newAnswers = checked
      ? [...currentAnswers, optionIndex]
      : currentAnswers.filter(i => i !== optionIndex);
    setAnswers({ ...answers, [currentQuestion.id]: newAnswers });
  };

  const handleFillBlankAnswer = (value: string) => {
    setAnswers({ ...answers, [currentQuestion.id]: value });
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

  const isCurrentAnswered = () => {
    const answer = answers[currentQuestion?.id];
    if (questionType === 'fill_blank') {
      return typeof answer === 'string' && answer.trim().length > 0;
    }
    if (questionType === 'multiple_select') {
      return Array.isArray(answer) && answer.length > 0;
    }
    return typeof answer === 'number';
  };

  const areAllAnswered = () => {
    return questions.every(q => {
      const answer = answers[q.id];
      const type = q.question_type || 'multiple_choice';
      if (type === 'fill_blank') {
        return typeof answer === 'string' && answer.trim().length > 0;
      }
      if (type === 'multiple_select') {
        return Array.isArray(answer) && answer.length > 0;
      }
      return typeof answer === 'number';
    });
  };

  if (showResults) {
    const correctCount = questions.filter(q => isAnswerCorrect(q, answers[q.id])).length;
    const score = Math.round((correctCount / questions.length) * 100);
    const passed = score >= passingScore;

    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader className="text-center">
          <div className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-4 ${
            passed ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400' : 'bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400'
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
          
          <div className="pt-6 space-y-3 text-left">
            {questions.map((q, idx) => {
              const isCorrect = isAnswerCorrect(q, answers[q.id]);
              const type = q.question_type || 'multiple_choice';
              return (
                <div key={q.id} className={`p-3 rounded-lg ${
                  isCorrect 
                    ? 'bg-emerald-50 dark:bg-emerald-950/30' 
                    : 'bg-red-50 dark:bg-red-950/30'
                }`}>
                  <div className="flex items-start gap-3">
                    {isCorrect ? (
                      <CheckCircle className="h-5 w-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <p className="text-sm font-medium">Q{idx + 1}: {q.question.substring(0, 60)}...</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {type === 'fill_blank' ? (
                          <>Your answer: "{answers[q.id]}" {!isCorrect && `(Correct: "${q.fill_blank_answer}")`}</>
                        ) : type === 'multiple_select' ? (
                          <>Selected: {((answers[q.id] as number[]) || []).map(i => i + 1).join(', ') || 'None'}</>
                        ) : (
                          <>Selected: {q.options[answers[q.id] as number] || 'None'}</>
                        )}
                      </p>
                    </div>
                  </div>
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
          <div className="flex items-center gap-3">
            {timeRemaining !== null && (
              <div className={`flex items-center gap-1 font-mono text-sm ${getTimeColor()}`}>
                <Clock className="h-4 w-4" />
                {formatTime(timeRemaining)}
                {timeRemaining <= 60 && <AlertTriangle className="h-4 w-4 animate-pulse" />}
              </div>
            )}
            <span className="text-sm text-muted-foreground">{Math.round(progress)}% complete</span>
          </div>
        </div>
        <Progress value={progress} className="h-2" />
        <div className="flex items-center gap-2 mt-4">
          <Badge variant="outline" className="text-xs">
            {questionType === 'multiple_choice' && 'Multiple Choice'}
            {questionType === 'multiple_select' && 'Select All That Apply'}
            {questionType === 'true_false' && 'True/False'}
            {questionType === 'fill_blank' && 'Fill in the Blank'}
          </Badge>
        </div>
        <CardTitle className="text-xl mt-2">{currentQuestion?.question}</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Multiple Choice */}
        {questionType === 'multiple_choice' && (
          <RadioGroup
            value={answers[currentQuestion?.id]?.toString()}
            onValueChange={handleSingleAnswer}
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
        )}

        {/* True/False */}
        {questionType === 'true_false' && (
          <RadioGroup
            value={answers[currentQuestion?.id]?.toString()}
            onValueChange={handleSingleAnswer}
            className="space-y-3"
          >
            {['True', 'False'].map((option, idx) => (
              <div
                key={idx}
                className={`flex items-center space-x-3 p-4 rounded-lg border transition-colors cursor-pointer ${
                  answers[currentQuestion?.id] === idx
                    ? 'border-primary bg-primary/5'
                    : 'hover:bg-muted/50'
                }`}
              >
                <RadioGroupItem value={idx.toString()} id={`tf-${idx}`} />
                <Label htmlFor={`tf-${idx}`} className="flex-1 cursor-pointer text-lg font-medium">
                  {option}
                </Label>
              </div>
            ))}
          </RadioGroup>
        )}

        {/* Multiple Select */}
        {questionType === 'multiple_select' && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Select all that apply:</p>
            {currentQuestion?.options.map((option, idx) => {
              const currentAnswers = (answers[currentQuestion?.id] as number[]) || [];
              const isChecked = currentAnswers.includes(idx);
              return (
                <div
                  key={idx}
                  className={`flex items-center space-x-3 p-4 rounded-lg border transition-colors cursor-pointer ${
                    isChecked
                      ? 'border-primary bg-primary/5'
                      : 'hover:bg-muted/50'
                  }`}
                  onClick={() => handleMultipleAnswer(idx, !isChecked)}
                >
                  <Checkbox 
                    checked={isChecked} 
                    id={`ms-${idx}`}
                    onCheckedChange={(checked) => handleMultipleAnswer(idx, !!checked)}
                  />
                  <Label htmlFor={`ms-${idx}`} className="flex-1 cursor-pointer">
                    {option}
                  </Label>
                </div>
              );
            })}
          </div>
        )}

        {/* Fill in the Blank */}
        {questionType === 'fill_blank' && (
          <div className="space-y-3">
            <Label htmlFor="fill-blank">Your Answer:</Label>
            <Input
              id="fill-blank"
              value={(answers[currentQuestion?.id] as string) || ''}
              onChange={(e) => handleFillBlankAnswer(e.target.value)}
              placeholder="Type your answer here..."
              className="text-lg"
            />
            {currentQuestion?.case_sensitive && (
              <p className="text-xs text-muted-foreground">Note: This answer is case-sensitive</p>
            )}
          </div>
        )}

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
              disabled={!isCurrentAnswered()}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={!areAllAnswered() || submitMutation.isPending}
            >
              Submit Quiz
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}
