import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Clock, 
  Star, 
  Users, 
  BookOpen,
  Play,
  CheckCircle,
  Award
} from "lucide-react";
import { Link } from "wouter";

interface CourseCardProps {
  course: {
    id: string;
    title: string;
    description: string;
    thumbnailUrl?: string;
    category: string;
    level: 'Beginner' | 'Intermediate' | 'Advanced';
    price: string;
    duration: number; // in minutes
    rating?: string;
    ratingCount?: string;
    instructor?: string;
    studentsCount?: string;
  };
  variant?: 'default' | 'enrolled' | 'completed';
  progress?: number;
  currentLesson?: string;
  showProgress?: boolean;
}

export function CourseCard({ 
  course, 
  variant = 'default', 
  progress = 0,
  currentLesson,
  showProgress = false 
}: CourseCardProps) {
  const getLevelColor = (level: string) => {
    switch (level) {
      case 'Beginner':
        return 'bg-green-100 text-green-800';
      case 'Intermediate':
        return 'bg-yellow-100 text-yellow-800';
      case 'Advanced':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  return (
    <Card className="overflow-hidden course-card cursor-pointer group">
      <Link href={`/courses/${course.id}`}>
        <div className="relative">
          <img
            src={course.thumbnailUrl || `https://images.unsplash.com/photo-1516321318423-f06f85e504b3?ixlib=rb-4.0.3&w=400&h=200&fit=crop`}
            alt={course.title}
            className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
          />
          
          {/* Overlay badges */}
          <div className="absolute top-2 left-2">
            <Badge
              variant="secondary"
              className={`text-xs ${getLevelColor(course.level)}`}
            >
              {course.level}
            </Badge>
          </div>

          {variant === 'completed' && (
            <div className="absolute top-2 right-2">
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-white" />
              </div>
            </div>
          )}

          {variant === 'enrolled' && (
            <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Button size="sm" className="bg-white/20 backdrop-blur-sm hover:bg-white/30">
                <Play className="w-4 h-4 mr-2" />
                Continue
              </Button>
            </div>
          )}
        </div>
        
        <CardContent className="p-4">
          {/* Category and Rating */}
          <div className="flex items-center justify-between mb-2">
            <Badge variant="outline" className="text-xs">
              {course.category}
            </Badge>
            <div className="flex items-center text-xs text-slate-500">
              <Star className="w-3 h-3 text-yellow-400 mr-1" />
              {course.rating || '4.5'} ({course.ratingCount || '1.2k'})
            </div>
          </div>
          
          {/* Title and Description */}
          <h3 className="font-semibold text-slate-900 mb-2 line-clamp-2 group-hover:text-primary transition-colors">
            {course.title}
          </h3>
          <p className="text-sm text-slate-600 mb-3 line-clamp-2">
            {course.description}
          </p>

          {/* Progress (for enrolled courses) */}
          {showProgress && variant === 'enrolled' && (
            <div className="mb-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-slate-600">Progress</span>
                <span className="text-xs font-medium text-slate-900">{progress}%</span>
              </div>
              <Progress value={progress} className="h-1" />
              {currentLesson && (
                <p className="text-xs text-slate-500 mt-1">{currentLesson}</p>
              )}
            </div>
          )}

          {/* Instructor (if provided) */}
          {course.instructor && (
            <div className="flex items-center mb-3 text-xs text-slate-500">
              <div className="w-5 h-5 bg-slate-200 rounded-full mr-2"></div>
              <span>by {course.instructor}</span>
            </div>
          )}
          
          {/* Course Stats */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-3 text-slate-500">
              <div className="flex items-center">
                <Clock className="w-4 h-4 mr-1" />
                {formatDuration(course.duration)}
              </div>
              {course.studentsCount && (
                <div className="flex items-center">
                  <Users className="w-4 h-4 mr-1" />
                  {course.studentsCount}
                </div>
              )}
            </div>
            
            {variant === 'completed' ? (
              <Badge className="bg-green-500 text-white">
                <Award className="w-3 h-3 mr-1" />
                Completed
              </Badge>
            ) : variant === 'enrolled' ? (
              <Badge variant="outline" className="text-primary border-primary">
                Enrolled
              </Badge>
            ) : (
              <span className="text-primary font-semibold">
                ${course.price}
              </span>
            )}
          </div>
        </CardContent>
      </Link>
    </Card>
  );
}
