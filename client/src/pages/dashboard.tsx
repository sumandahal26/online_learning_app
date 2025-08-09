import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ProgressRing } from "@/components/progress-ring";
import { 
  BookOpen, 
  CheckCircle, 
  Award, 
  Flame, 
  Play, 
  Clock, 
  Eye, 
  ThumbsUp,
  Bell,
  Plus,
  Trophy,
  Medal,
  Star,
  Download
} from "lucide-react";
import { Link } from "wouter";

interface DashboardStats {
  enrolledCount: number;
  completedCount: number;
  certificateCount: number;
  streak: number;
  weeklyProgress: number;
  totalHours: number;
  goalHours: number;
  dailyAverage: number;
}

interface CurrentCourse {
  id: string;
  title: string;
  thumbnailUrl: string;
  currentLesson: string;
  progress: number;
}

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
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
  }, [isAuthenticated, isLoading, toast]);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
    enabled: isAuthenticated,
  });

  const { data: currentCourses, isLoading: coursesLoading } = useQuery({
    queryKey: ["/api/dashboard/current-courses"],
    enabled: isAuthenticated,
  });

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const dashboardStats: DashboardStats = stats || {
    enrolledCount: 0,
    completedCount: 0,
    certificateCount: 0,
    streak: 0,
    weeklyProgress: 0,
    totalHours: 0,
    goalHours: 40,
    dailyAverage: 0,
  };

  const courses: CurrentCourse[] = currentCourses || [];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dashboard Header */}
        <div className="mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 mb-2">
                Welcome back, {user?.firstName || 'Learner'}!
              </h1>
              <p className="text-slate-600">Continue your learning journey</p>
            </div>
            <div className="mt-4 lg:mt-0">
              <Button asChild>
                <Link href="/courses">
                  <Plus className="mr-2 h-4 w-4" />
                  Browse New Courses
                </Link>
              </Button>
            </div>
          </div>
          
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Courses Enrolled</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {statsLoading ? (
                        <Skeleton className="h-8 w-8" />
                      ) : (
                        dashboardStats.enrolledCount
                      )}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <BookOpen className="h-6 w-6 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Completed</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {statsLoading ? (
                        <Skeleton className="h-8 w-8" />
                      ) : (
                        dashboardStats.completedCount
                      )}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <CheckCircle className="h-6 w-6 text-secondary" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Certificates</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {statsLoading ? (
                        <Skeleton className="h-8 w-8" />
                      ) : (
                        dashboardStats.certificateCount
                      )}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <Award className="h-6 w-6 text-accent" />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-slate-600 text-sm font-medium">Learning Streak</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {statsLoading ? (
                        <Skeleton className="h-8 w-8" />
                      ) : (
                        `${dashboardStats.streak} days`
                      )}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Flame className="h-6 w-6 text-orange-500" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-8">
            {/* Continue Learning Section */}
            <Card>
              <CardHeader>
                <CardTitle>Continue Learning</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {coursesLoading ? (
                  <div className="p-6 space-y-4">
                    {[1, 2].map((i) => (
                      <div key={i} className="flex items-start space-x-4">
                        <Skeleton className="w-20 h-14 rounded-lg" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-3 w-1/2" />
                          <Skeleton className="h-2 w-full" />
                        </div>
                        <Skeleton className="h-10 w-20" />
                      </div>
                    ))}
                  </div>
                ) : courses.length === 0 ? (
                  <div className="p-6 text-center text-slate-500">
                    <BookOpen className="mx-auto h-12 w-12 mb-4 text-slate-300" />
                    <p>No courses in progress</p>
                    <Button className="mt-4" asChild>
                      <Link href="/courses">Browse Courses</Link>
                    </Button>
                  </div>
                ) : (
                  courses.map((course, index) => (
                    <div key={course.id} className={`p-6 ${index < courses.length - 1 ? 'border-b border-slate-100' : ''}`}>
                      <div className="flex items-start space-x-4">
                        <div className="relative">
                          <img 
                            src={course.thumbnailUrl || `https://images.unsplash.com/photo-1555066931-4365d14bab8c?ixlib=rb-4.0.3&w=120&h=80&fit=crop`}
                            alt={`${course.title} thumbnail`} 
                            className="w-20 h-14 rounded-lg object-cover"
                          />
                          <div className="absolute inset-0 bg-black bg-opacity-40 rounded-lg flex items-center justify-center">
                            <Play className="h-4 w-4 text-white" />
                          </div>
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-slate-900 truncate">{course.title}</h3>
                          <p className="text-sm text-slate-600 mb-2">{course.currentLesson}</p>
                          
                          <div className="flex items-center space-x-3">
                            <Progress value={course.progress} className="flex-1" />
                            <span className="text-xs text-slate-500 font-medium">{course.progress}%</span>
                          </div>
                        </div>
                        
                        <Button asChild>
                          <Link href={`/courses/${course.id}`}>Continue</Link>
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Learning Progress */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Weekly Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center mb-6">
                  <ProgressRing 
                    percentage={dashboardStats.weeklyProgress} 
                    size={96} 
                    strokeWidth={8}
                  />
                  <p className="text-slate-600 mt-2">{dashboardStats.totalHours} hours this week</p>
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Goal: {dashboardStats.goalHours} hours</span>
                    <span className="text-slate-900 font-medium">{dashboardStats.totalHours}/{dashboardStats.goalHours} hrs</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Daily average</span>
                    <span className="text-slate-900 font-medium">{dashboardStats.dailyAverage} hours</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Streak</span>
                    <span className="text-secondary font-medium">{dashboardStats.streak} days 🔥</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recent Achievements */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Achievements</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center space-x-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                    <div className="w-10 h-10 bg-accent rounded-full flex items-center justify-center">
                      <Trophy className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h4 className="font-medium text-slate-900">Course Master</h4>
                      <p className="text-sm text-slate-600">Completed React Masterclass</p>
                      <p className="text-xs text-slate-500">2 days ago</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg border border-green-200">
                    <div className="w-10 h-10 bg-secondary rounded-full flex items-center justify-center">
                      <Medal className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h4 className="font-medium text-slate-900">Quiz Champion</h4>
                      <p className="text-sm text-slate-600">Perfect score on 5 quizzes</p>
                      <p className="text-xs text-slate-500">1 week ago</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                      <Star className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h4 className="font-medium text-slate-900">Dedication Award</h4>
                      <p className="text-sm text-slate-600">10-day learning streak</p>
                      <p className="text-xs text-slate-500">2 weeks ago</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Certificate Preview */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Latest Certificate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="border-2 border-dashed border-slate-200 rounded-lg p-4 text-center">
                  <div className="bg-gradient-to-br from-slate-100 to-slate-200 rounded-lg p-4 mb-4">
                    <div className="bg-white rounded border-2 border-slate-300 p-4">
                      <div className="text-center">
                        <div className="w-8 h-8 bg-primary rounded-full mx-auto mb-2 flex items-center justify-center">
                          <Award className="h-4 w-4 text-white" />
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm mb-1">Certificate of Completion</h4>
                        <p className="text-xs text-slate-600 mb-2">React Development Masterclass</p>
                        <p className="text-xs text-slate-500">Awarded to {user?.firstName} {user?.lastName}</p>
                        <p className="text-xs text-slate-400">December 2024</p>
                      </div>
                    </div>
                  </div>
                  
                  <Button>
                    <Download className="mr-2 h-4 w-4" />
                    Download PDF
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
