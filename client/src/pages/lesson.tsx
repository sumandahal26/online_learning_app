import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { VideoPlayer } from "@/components/video-player";
import { 
  ChevronLeft, 
  ChevronRight, 
  BookOpen, 
  PlayCircle,
  CheckCircle,
  Clock,
  ArrowLeft
} from "lucide-react";
import type { Lesson } from "@shared/schema";

interface LessonWithProgress extends Lesson {
  watchedSeconds: number;
  completed: boolean;
}

interface CourseLessons {
  courseId: string;
  courseTitle: string;
  lessons: LessonWithProgress[];
  currentIndex: number;
}

export default function LessonPage() {
  const params = useParams();
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [watchedSeconds, setWatchedSeconds] = useState(0);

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

  const { data: lesson, isLoading: lessonLoading } = useQuery<LessonWithProgress>({
    queryKey: ["/api/lessons", params.id],
    enabled: isAuthenticated && !!params.id,
  });

  const { data: courseLessons, isLoading: courseLessonsLoading } = useQuery<CourseLessons>({
    queryKey: ["/api/courses", lesson?.courseId, "lessons"],
    enabled: isAuthenticated && !!lesson?.courseId,
  });

  const progressMutation = useMutation({
    mutationFn: async (data: { watchedSeconds: number; completed: boolean }) => {
      await apiRequest("POST", `/api/lessons/${params.id}/progress`, data);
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
    },
  });

  const handleProgress = (seconds: number) => {
    setWatchedSeconds(seconds);
    progressMutation.mutate({ watchedSeconds: seconds, completed: false });
  };

  const handleComplete = () => {
    progressMutation.mutate({ watchedSeconds: lesson?.duration || 0, completed: true });
    toast({
      title: "Lesson Completed!",
      description: "Great job! You can now move to the next lesson.",
    });
    queryClient.invalidateQueries({
      queryKey: ["/api/courses", lesson?.courseId, "lessons"]
    });
  };

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading lesson...</p>
        </div>
      </div>
    );
  }

  if (lessonLoading || courseLessonsLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-3">
              <Skeleton className="w-full aspect-video mb-6" />
              <Skeleton className="h-8 w-3/4 mb-4" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-2/3" />
            </div>
            <div>
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6">
            <div className="text-center">
              <PlayCircle className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-slate-900 mb-2">Lesson Not Found</h1>
              <p className="text-slate-600 mb-4">
                The lesson you're looking for doesn't exist or you don't have access to it.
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

  const currentLessonIndex = courseLessons?.lessons.findIndex(l => l.id === lesson.id) || 0;
  const previousLesson = courseLessons?.lessons[currentLessonIndex - 1];
  const nextLesson = courseLessons?.lessons[currentLessonIndex + 1];
  const completedLessons = courseLessons?.lessons.filter(l => l.completed).length || 0;
  const totalLessons = courseLessons?.lessons.length || 0;
  const courseProgress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center space-x-2 mb-6 text-sm">
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/courses/${lesson.courseId}`}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Course
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Video Player */}
            <VideoPlayer
              videoUrl={lesson.videoUrl || "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"}
              title={lesson.title}
              duration={lesson.duration}
              onProgress={handleProgress}
              onComplete={handleComplete}
            />

            {/* Lesson Navigation */}
            <div className="flex items-center justify-between mt-6 mb-8">
              <div>
                {previousLesson ? (
                  <Button variant="outline" asChild>
                    <Link href={`/lessons/${previousLesson.id}`}>
                      <ChevronLeft className="w-4 h-4 mr-2" />
                      Previous Lesson
                    </Link>
                  </Button>
                ) : (
                  <div></div>
                )}
              </div>
              
              <div className="flex items-center space-x-4">
                <span className="text-sm text-slate-600">
                  Lesson {currentLessonIndex + 1} of {totalLessons}
                </span>
                {!lesson.completed && (
                  <Button onClick={handleComplete}>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Mark as Complete
                  </Button>
                )}
              </div>

              <div>
                {nextLesson ? (
                  <Button asChild>
                    <Link href={`/lessons/${nextLesson.id}`}>
                      Next Lesson
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Link>
                  </Button>
                ) : lesson.completed ? (
                  <Badge className="bg-green-500 text-white">
                    Course Completed! 🎉
                  </Badge>
                ) : (
                  <div></div>
                )}
              </div>
            </div>

            {/* Lesson Info */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h1 className="text-2xl font-bold text-slate-900 mb-2">{lesson.title}</h1>
                    {lesson.description && (
                      <p className="text-slate-600 mb-4">{lesson.description}</p>
                    )}
                    
                    <div className="flex items-center space-x-4 text-sm text-slate-500">
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-1" />
                        {Math.floor(lesson.duration / 60)}:{(lesson.duration % 60).toString().padStart(2, '0')}
                      </div>
                      {lesson.completed && (
                        <div className="flex items-center text-green-600">
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Completed
                        </div>
                      )}
                      {watchedSeconds > 0 && !lesson.completed && (
                        <div className="text-primary">
                          Progress: {Math.round((watchedSeconds / lesson.duration) * 100)}%
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Course Progress */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-slate-900 mb-4">Course Progress</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-slate-600">Overall Progress</span>
                      <span className="text-sm font-medium">{courseProgress}%</span>
                    </div>
                    <Progress value={courseProgress} />
                  </div>
                  <div className="text-sm text-slate-600">
                    {completedLessons} of {totalLessons} lessons completed
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Course Content */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-slate-900 mb-4">Course Content</h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {courseLessons?.lessons.map((courseLesson, index) => (
                    <div
                      key={courseLesson.id}
                      className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
                        courseLesson.id === lesson.id
                          ? 'bg-blue-50 border border-blue-200'
                          : 'hover:bg-slate-50 cursor-pointer'
                      }`}
                    >
                      <div className="flex-shrink-0">
                        {courseLesson.completed ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : courseLesson.id === lesson.id ? (
                          <PlayCircle className="w-5 h-5 text-primary" />
                        ) : (
                          <div className="w-5 h-5 bg-slate-200 rounded-full flex items-center justify-center">
                            <span className="text-xs font-medium text-slate-600">{index + 1}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <Link href={`/lessons/${courseLesson.id}`}>
                          <h4 className={`text-sm font-medium truncate ${
                            courseLesson.id === lesson.id ? 'text-primary' : 'text-slate-900'
                          }`}>
                            {courseLesson.title}
                          </h4>
                          <p className="text-xs text-slate-500">
                            {Math.floor(courseLesson.duration / 60)}:{(courseLesson.duration % 60).toString().padStart(2, '0')}
                          </p>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Course Resources */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-slate-900 mb-4">Resources</h3>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2 text-sm">
                    <BookOpen className="w-4 h-4 text-slate-400" />
                    <span>Course materials</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm">
                    <PlayCircle className="w-4 h-4 text-slate-400" />
                    <span>Exercise files</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm">
                    <BookOpen className="w-4 h-4 text-slate-400" />
                    <span>Additional readings</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
