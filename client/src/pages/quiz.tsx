import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, 
  ArrowRight, 
  CheckCircle, 
  XCircle,
  Award,
  RefreshCw,
  BookOpen
} from "lucide-react";
import { Link } from "wouter";
import type { Quiz, QuizQuestion, QuizAttempt } from "@shared/schema";

interface QuizWithQuestions extends Quiz {
  questions: QuizQuestion[];
}

interface QuizResult extends QuizAttempt {
  questionResults: Array<{
    question: QuizQuestion;
    userAnswer: string;
    correct: boolean;
  }>;
}

export default function QuizPage() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: quiz, isLoading: quizLoading } = useQuery<QuizWithQuestions>({
    queryKey: ["/api/quizzes", params.id],
    enabled: isAuthenticated && !!params.id,
  });

  const submitMutation = useMutation({
    mutationFn: async (quizAnswers: Record<string, string>) => {
      const response = await apiRequest("POST", `/api/quizzes/${params.id}/submit`, { answers: quizAnswers });
      return response.json();
    },
    onSuccess: (result) => {
      setIsSubmitted(true);
      
      // Calculate detailed results
      const questionResults = quiz?.questions.map(question => ({
        question,
        userAnswer: answers[question.id],
        correct: answers[question.id] === question.correctAnswer,
      })) || [];

      setQuizResult({
        ...result,
        questionResults,
      });

      if (result.passed) {
        toast({
          title: "Congratulations!",
          description: `You passed with a score of ${result.score}%`,
        });
      } else {
        toast({
          title: "Quiz Complete",
          description: `You scored ${result.score}%. You can retake the quiz to improve your score.`,
          variant: "destructive",
        });
      }

      queryClient.invalidateQueries({
        queryKey: ["/api/dashboard/stats"]
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Submission Failed",
        description: "Please try again later.",
        variant: "destructive",
      });
    },
  });

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading quiz...</p>
        </div>
      </div>
    );
  }

  if (quizLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-8 w-64 mb-6" />
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-2 w-full" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-6 w-full" />
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center space-x-2">
                  <Skeleton className="h-4 w-4 rounded-full" />
                  <Skeleton className="h-4 flex-1" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6">
            <div className="text-center">
              <BookOpen className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-slate-900 mb-2">Quiz Not Found</h1>
              <p className="text-slate-600 mb-4">
                The quiz you're looking for doesn't exist or you don't have access to it.
              </p>
              <Button asChild>
                <Link href="/courses">Browse Courses</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / quiz.questions.length) * 100;
  const answeredQuestions = Object.keys(answers).length;

  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSubmit = () => {
    if (answeredQuestions < quiz.questions.length) {
      toast({
        title: "Incomplete Quiz",
        description: "Please answer all questions before submitting.",
        variant: "destructive",
      });
      return;
    }
    submitMutation.mutate(answers);
  };

  const handleRetake = () => {
    setAnswers({});
    setCurrentQuestionIndex(0);
    setIsSubmitted(false);
    setQuizResult(null);
  };

  if (isSubmitted && quizResult) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-6">
            <Button variant="ghost" asChild>
              <Link href={quiz.courseId ? `/courses/${quiz.courseId}` : "/courses"}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Course
              </Link>
            </Button>
          </div>

          {/* Results Summary */}
          <Card className="mb-8">
            <CardContent className="p-8 text-center">
              <div className="mb-6">
                {quizResult.passed ? (
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-10 h-10 text-green-600" />
                  </div>
                ) : (
                  <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <XCircle className="w-10 h-10 text-red-600" />
                  </div>
                )}
                
                <h1 className="text-3xl font-bold text-slate-900 mb-2">
                  {quizResult.passed ? "Congratulations!" : "Quiz Complete"}
                </h1>
                <p className="text-lg text-slate-600 mb-6">
                  {quizResult.passed 
                    ? "You've successfully passed this quiz!"
                    : "You can retake the quiz to improve your score."
                  }
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div>
                  <div className="text-3xl font-bold text-primary mb-2">{quizResult.score}%</div>
                  <p className="text-slate-600">Your Score</p>
                </div>
                <div>
                  <div className="text-3xl font-bold text-slate-900 mb-2">
                    {quizResult.questionResults.filter(r => r.correct).length}/{quizResult.totalQuestions}
                  </div>
                  <p className="text-slate-600">Correct Answers</p>
                </div>
                <div>
                  <div className="text-3xl font-bold text-slate-900 mb-2">{quiz.passingScore || 70}%</div>
                  <p className="text-slate-600">Passing Score</p>
                </div>
              </div>

              <div className="flex justify-center space-x-4">
                {!quizResult.passed && (
                  <Button onClick={handleRetake} variant="outline">
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Retake Quiz
                  </Button>
                )}
                <Button asChild>
                  <Link href={quiz.courseId ? `/courses/${quiz.courseId}` : "/courses"}>
                    Continue Learning
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Detailed Results */}
          <Card>
            <CardHeader>
              <CardTitle>Detailed Results</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {quizResult.questionResults.map((result, index) => (
                <div key={result.question.id} className="border-b border-slate-200 pb-6 last:border-b-0">
                  <div className="flex items-start space-x-3 mb-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                      result.correct ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {result.correct ? '✓' : '✗'}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-slate-900 mb-2">
                        Question {index + 1}: {result.question.question}
                      </h3>
                      
                      {result.question.type === 'multiple_choice' && result.question.options && (
                        <div className="space-y-2">
                          {(result.question.options as string[]).map((option, optionIndex) => {
                            const optionLetter = String.fromCharCode(65 + optionIndex);
                            const isCorrect = option === result.question.correctAnswer;
                            const isSelected = option === result.userAnswer;
                            
                            return (
                              <div
                                key={optionIndex}
                                className={`p-3 rounded-lg border text-sm ${
                                  isCorrect
                                    ? 'bg-green-50 border-green-200 text-green-800'
                                    : isSelected && !isCorrect
                                    ? 'bg-red-50 border-red-200 text-red-800'
                                    : 'bg-slate-50 border-slate-200 text-slate-600'
                                }`}
                              >
                                <div className="flex items-center space-x-2">
                                  <span className="font-medium">{optionLetter}.</span>
                                  <span>{option}</span>
                                  {isCorrect && <CheckCircle className="w-4 h-4 text-green-600" />}
                                  {isSelected && !isCorrect && <XCircle className="w-4 h-4 text-red-600" />}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                      
                      {result.question.explanation && (
                        <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <p className="text-sm text-blue-800">
                            <strong>Explanation:</strong> {result.question.explanation}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <Button variant="ghost" asChild>
            <Link href={quiz.courseId ? `/courses/${quiz.courseId}` : "/courses"}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Course
            </Link>
          </Button>
        </div>

        {/* Quiz Header */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl">{quiz.title}</CardTitle>
                {quiz.description && (
                  <p className="text-slate-600 mt-2">{quiz.description}</p>
                )}
              </div>
              <Badge variant="outline" className="text-sm">
                Question {currentQuestionIndex + 1} of {quiz.questions.length}
              </Badge>
            </div>
            
            {/* Progress Bar */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-slate-600">Progress</span>
                <span className="text-sm font-medium">{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} />
            </div>
          </CardHeader>
        </Card>

        {/* Question */}
        <Card className="mb-8">
          <CardContent className="p-8">
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-slate-900 mb-6">
                {currentQuestion.question}
              </h2>
              
              {currentQuestion.type === 'multiple_choice' && currentQuestion.options && (
                <div className="space-y-3">
                  {(currentQuestion.options as string[]).map((option, index) => {
                    const optionLetter = String.fromCharCode(65 + index);
                    const isSelected = answers[currentQuestion.id] === option;
                    
                    return (
                      <label
                        key={index}
                        className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
                          isSelected
                            ? 'border-primary bg-blue-50'
                            : 'border-slate-200 hover:border-primary hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={currentQuestion.id}
                          value={option}
                          checked={isSelected}
                          onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                          className="sr-only"
                        />
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mr-3 ${
                          isSelected ? 'border-primary bg-primary' : 'border-slate-300'
                        }`}>
                          {isSelected && <div className="w-2 h-2 bg-white rounded-full" />}
                        </div>
                        <span className={`font-medium mr-3 ${isSelected ? 'text-primary' : 'text-slate-700'}`}>
                          {optionLetter}.
                        </span>
                        <span className={isSelected ? 'text-primary' : 'text-slate-700'}>
                          {option}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              {currentQuestion.type === 'true_false' && (
                <div className="space-y-3">
                  {['True', 'False'].map((option) => {
                    const isSelected = answers[currentQuestion.id] === option;
                    
                    return (
                      <label
                        key={option}
                        className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
                          isSelected
                            ? 'border-primary bg-blue-50'
                            : 'border-slate-200 hover:border-primary hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={currentQuestion.id}
                          value={option}
                          checked={isSelected}
                          onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                          className="sr-only"
                        />
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mr-3 ${
                          isSelected ? 'border-primary bg-primary' : 'border-slate-300'
                        }`}>
                          {isSelected && <div className="w-2 h-2 bg-white rounded-full" />}
                        </div>
                        <span className={isSelected ? 'text-primary font-medium' : 'text-slate-700'}>
                          {option}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentQuestionIndex === 0}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Previous
          </Button>

          <div className="flex items-center space-x-4">
            <span className="text-sm text-slate-500">
              {answeredQuestions} of {quiz.questions.length} answered
            </span>
            
            {currentQuestionIndex === quiz.questions.length - 1 ? (
              <Button
                onClick={handleSubmit}
                disabled={submitMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                {submitMutation.isPending ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Submitting...
                  </>
                ) : (
                  <>
                    <Award className="w-4 h-4 mr-2" />
                    Submit Quiz
                  </>
                )}
              </Button>
            ) : (
              <Button
                onClick={handleNext}
                disabled={currentQuestionIndex === quiz.questions.length - 1}
              >
                Next
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
