import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Award, 
  Download, 
  Calendar,
  BookOpen,
  ExternalLink,
  Trophy
} from "lucide-react";
import { Link } from "wouter";
import type { Certificate } from "@shared/schema";

interface CertificateWithCourse extends Certificate {
  courseTitle: string;
}

export default function Certificates() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();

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

  const { data: certificates, isLoading: certificatesLoading } = useQuery<CertificateWithCourse[]>({
    queryKey: ["/api/certificates"],
    enabled: isAuthenticated,
  });

  const handleDownload = async (certificateId: string, courseTitle: string) => {
    try {
      const response = await fetch(`/api/certificates/${certificateId}/download`, {
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Download failed');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `certificate-${courseTitle.replace(/\s+/g, '-').toLowerCase()}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Download Started",
        description: "Your certificate is being downloaded.",
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Please try again later.",
        variant: "destructive",
      });
    }
  };

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading certificates...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-accent rounded-lg flex items-center justify-center">
              <Award className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900">My Certificates</h1>
              <p className="text-slate-600">Your earned certificates and achievements</p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                    <Award className="h-6 w-6 text-accent" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">
                      {certificatesLoading ? (
                        <Skeleton className="h-8 w-8" />
                      ) : (
                        certificates?.length || 0
                      )}
                    </div>
                    <div className="text-sm text-slate-600">Total Certificates</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <BookOpen className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">
                      {certificatesLoading ? (
                        <Skeleton className="h-8 w-12" />
                      ) : (
                        certificates?.length || 0
                      )}
                    </div>
                    <div className="text-sm text-slate-600">Courses Completed</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                    <Trophy className="h-6 w-6 text-secondary" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">
                      {certificatesLoading ? (
                        <Skeleton className="h-8 w-8" />
                      ) : (
                        '95%'
                      )}
                    </div>
                    <div className="text-sm text-slate-600">Success Rate</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Certificates Grid */}
        {certificatesLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="w-full h-48" />
                <CardContent className="p-6">
                  <Skeleton className="h-6 w-3/4 mb-3" />
                  <Skeleton className="h-4 w-1/2 mb-4" />
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : certificates && certificates.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certificates.map((certificate) => (
              <Card key={certificate.id} className="overflow-hidden hover:shadow-lg transition-all">
                {/* Certificate Preview */}
                <div className="bg-gradient-to-br from-slate-100 to-slate-200 p-6">
                  <div className="bg-white rounded-lg border-2 border-slate-300 p-6 text-center shadow-sm">
                    <div className="w-12 h-12 bg-primary rounded-full mx-auto mb-3 flex items-center justify-center">
                      <Award className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="font-bold text-slate-900 text-lg mb-1">
                      Certificate of Completion
                    </h3>
                    <p className="text-sm text-slate-600 mb-2 font-medium">
                      {certificate.courseTitle}
                    </p>
                    <p className="text-xs text-slate-500 mb-1">
                      Awarded to {user?.firstName} {user?.lastName}
                    </p>
                    <p className="text-xs text-slate-400">
                      {new Date(certificate.issuedAt).toLocaleDateString('en-US', {
                        month: 'long',
                        year: 'numeric'
                      })}
                    </p>
                  </div>
                </div>

                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-900 mb-1">
                        {certificate.courseTitle}
                      </h3>
                      <div className="flex items-center text-sm text-slate-500 mb-3">
                        <Calendar className="w-4 h-4 mr-1" />
                        Earned {new Date(certificate.issuedAt).toLocaleDateString()}
                      </div>
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        Verified
                      </Badge>
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    <Button
                      onClick={() => handleDownload(certificate.id, certificate.courseTitle)}
                      className="flex-1"
                      size="sm"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download PDF
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/courses/${certificate.courseId}`}>
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Award className="w-12 h-12 text-slate-400" />
            </div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">
              No Certificates Yet
            </h3>
            <p className="text-slate-600 mb-6 max-w-md mx-auto">
              Complete courses to earn certificates that showcase your achievements and skills.
            </p>
            <Button asChild>
              <Link href="/courses">
                <BookOpen className="w-4 h-4 mr-2" />
                Browse Courses
              </Link>
            </Button>
          </div>
        )}

        {/* Certificate Benefits */}
        <div className="mt-16">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Trophy className="w-6 h-6 text-accent" />
                <span>Certificate Benefits</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <Award className="w-6 h-6 text-primary" />
                  </div>
                  <h4 className="font-semibold text-slate-900 mb-2">Industry Recognition</h4>
                  <p className="text-sm text-slate-600">
                    Certificates are recognized by leading companies and organizations
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <ExternalLink className="w-6 h-6 text-secondary" />
                  </div>
                  <h4 className="font-semibold text-slate-900 mb-2">LinkedIn Integration</h4>
                  <p className="text-sm text-slate-600">
                    Add certificates directly to your LinkedIn profile to showcase skills
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <BookOpen className="w-6 h-6 text-accent" />
                  </div>
                  <h4 className="font-semibold text-slate-900 mb-2">Career Advancement</h4>
                  <p className="text-sm text-slate-600">
                    Use certificates to demonstrate expertise to employers and clients
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
