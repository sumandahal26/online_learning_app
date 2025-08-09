import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ArrowRight, CheckCircle } from "lucide-react";

interface QuizQuestion {
  id: string;
  question: string;
  type: 'multiple_choice' | 'true_false' | 'text';
  options?: string[];
  correctAnswer: string;
  explanation?: string;
}

interface QuizInterfaceProps {
  questions: QuizQuestion[];
  onComplete: (answers: Record<string, string>, score: number) => void;
  title?: string;
}

export function QuizInterface({ questions, onComplete, title = "Quick Knowledge Check" }: QuizInterfaceProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showResults, setShowResults] = useState(false);

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
  const answeredQuestions = Object.keys(answers).length;

  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleComplete = () => {
    // Calculate score
    let correctCount = 0;
    questions.forEach(question => {
      if (answers[question.id] === question.correctAnswer) {
        correctCount++;
      }
    });
    
    const score = Math.round((correctCount / questions.length) * 100);
    onComplete(answers, score);
    setShowResults(true);
  };

  const handleRetake = () => {
    setAnswers({});
    setCurrentQuestionIndex(0);
    setShowResults(false);
  };

  if (showResults) {
    const correctCount = questions.filter(q => answers[q.id] === q.correctAnswer).length;
    const score = Math.round((correctCount / questions.length) * 100);

    return (
      <Card>
        <CardContent className="p-6 text-center">
          <div className="mb-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Quiz Complete!</h3>
            <p className="text-slate-600">You scored {score}% on this quiz</p>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6 text-center">
            <div>
              <div className="text-2xl font-bold text-primary">{score}%</div>
              <div className="text-sm text-slate-600">Score</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900">{correctCount}/{questions.length}</div>
              <div className="text-sm text-slate-600">Correct</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900">{questions.length}</div>
              <div className="text-sm text-slate-600">Total</div>
            </div>
          </div>

          <div className="flex justify-center space-x-3">
            <Button variant="outline" onClick={handleRetake}>
              Retake Quiz
            </Button>
            <Button>Continue Learning</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-900">{title}</h2>
          <Badge variant="outline">
            Question {currentQuestionIndex + 1} of {questions.length}
          </Badge>
        </div>
        
        {/* Progress indicator */}
        <div className="w-full bg-slate-200 rounded-full h-2 mb-8">
          <div 
            className="bg-secondary rounded-full h-2 transition-all duration-300" 
            style={{ width: `${progress}%` }}
          />
        </div>
        
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-slate-900 mb-6">
            {currentQuestion.question}
          </h3>
          
          {/* Quiz Options */}
          {currentQuestion.type === 'multiple_choice' && currentQuestion.options && (
            <div className="space-y-3">
              {currentQuestion.options.map((option, index) => {
                const optionLetter = String.fromCharCode(65 + index); // A, B, C, D
                const isSelected = answers[currentQuestion.id] === option;
                
                return (
                  <label 
                    key={index}
                    className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
                      isSelected 
                        ? 'border-primary bg-blue-50' 
                        : 'border-slate-200 hover:border-primary'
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
                        : 'border-slate-200 hover:border-primary'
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
        
        <div className="flex justify-between items-center">
          <Button 
            variant="ghost" 
            onClick={handlePrevious}
            disabled={currentQuestionIndex === 0}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Previous
          </Button>
          
          <div className="flex items-center space-x-3">
            <span className="text-sm text-slate-500">
              Progress: {answeredQuestions}/{questions.length}
            </span>
            <Button 
              onClick={handleNext}
              disabled={!answers[currentQuestion.id]}
            >
              {currentQuestionIndex === questions.length - 1 ? 'Finish' : 'Next Question'}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
