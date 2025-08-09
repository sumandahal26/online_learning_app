import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertEnrollmentSchema, insertLessonProgressSchema, insertQuizAttemptSchema } from "@shared/schema";
import PDFDocument from 'pdfkit';
import { Readable } from 'stream';

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Dashboard routes
  app.get('/api/dashboard/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getUserDashboardStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  app.get('/api/dashboard/current-courses', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const courses = await storage.getUserCurrentCourses(userId);
      res.json(courses);
    } catch (error) {
      console.error("Error fetching current courses:", error);
      res.status(500).json({ message: "Failed to fetch current courses" });
    }
  });

  // Course routes
  app.get('/api/courses', async (req, res) => {
    try {
      const { category, level, search } = req.query;
      const courses = await storage.getCourses({
        category: category as string,
        level: level as string,
        search: search as string,
      });
      res.json(courses);
    } catch (error) {
      console.error("Error fetching courses:", error);
      res.status(500).json({ message: "Failed to fetch courses" });
    }
  });

  app.get('/api/courses/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const course = await storage.getCourseById(id);
      if (!course) {
        return res.status(404).json({ message: "Course not found" });
      }
      res.json(course);
    } catch (error) {
      console.error("Error fetching course:", error);
      res.status(500).json({ message: "Failed to fetch course" });
    }
  });

  app.post('/api/courses/:id/enroll', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id: courseId } = req.params;
      
      const enrollmentData = insertEnrollmentSchema.parse({
        userId,
        courseId,
      });
      
      const enrollment = await storage.enrollInCourse(enrollmentData);
      res.json(enrollment);
    } catch (error) {
      console.error("Error enrolling in course:", error);
      res.status(500).json({ message: "Failed to enroll in course" });
    }
  });

  app.get('/api/courses/:id/lessons', isAuthenticated, async (req: any, res) => {
    try {
      const { id: courseId } = req.params;
      const userId = req.user.claims.sub;
      const lessons = await storage.getCourseLessonsWithProgress(courseId, userId);
      res.json(lessons);
    } catch (error) {
      console.error("Error fetching course lessons:", error);
      res.status(500).json({ message: "Failed to fetch course lessons" });
    }
  });

  // Lesson routes
  app.get('/api/lessons/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const lesson = await storage.getLessonById(id);
      if (!lesson) {
        return res.status(404).json({ message: "Lesson not found" });
      }
      res.json(lesson);
    } catch (error) {
      console.error("Error fetching lesson:", error);
      res.status(500).json({ message: "Failed to fetch lesson" });
    }
  });

  app.post('/api/lessons/:id/progress', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id: lessonId } = req.params;
      const { watchedSeconds, completed } = req.body;
      
      const progressData = insertLessonProgressSchema.parse({
        userId,
        lessonId,
        watchedSeconds,
        completed,
      });
      
      const progress = await storage.updateLessonProgress(progressData);
      res.json(progress);
    } catch (error) {
      console.error("Error updating lesson progress:", error);
      res.status(500).json({ message: "Failed to update lesson progress" });
    }
  });

  // Quiz routes
  app.get('/api/quizzes/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const quiz = await storage.getQuizWithQuestions(id);
      if (!quiz) {
        return res.status(404).json({ message: "Quiz not found" });
      }
      res.json(quiz);
    } catch (error) {
      console.error("Error fetching quiz:", error);
      res.status(500).json({ message: "Failed to fetch quiz" });
    }
  });

  app.post('/api/quizzes/:id/submit', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id: quizId } = req.params;
      const { answers } = req.body;
      
      const quiz = await storage.getQuizWithQuestions(quizId);
      if (!quiz) {
        return res.status(404).json({ message: "Quiz not found" });
      }
      
      // Calculate score
      let correctCount = 0;
      const totalQuestions = quiz.questions.length;
      
      quiz.questions.forEach((question) => {
        if (answers[question.id] === question.correctAnswer) {
          correctCount++;
        }
      });
      
      const score = Math.round((correctCount / totalQuestions) * 100);
      const passed = score >= (quiz.passingScore || 70);
      
      const attemptData = insertQuizAttemptSchema.parse({
        userId,
        quizId,
        score,
        totalQuestions,
        passed,
        answers,
      });
      
      const attempt = await storage.createQuizAttempt(attemptData);
      res.json(attempt);
    } catch (error) {
      console.error("Error submitting quiz:", error);
      res.status(500).json({ message: "Failed to submit quiz" });
    }
  });

  // Certificate routes
  app.get('/api/certificates', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const certificates = await storage.getUserCertificates(userId);
      res.json(certificates);
    } catch (error) {
      console.error("Error fetching certificates:", error);
      res.status(500).json({ message: "Failed to fetch certificates" });
    }
  });

  app.get('/api/certificates/:id/download', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id: certificateId } = req.params;
      
      const certificate = await storage.getCertificateById(certificateId);
      if (!certificate || certificate.userId !== userId) {
        return res.status(404).json({ message: "Certificate not found" });
      }
      
      // Generate PDF certificate
      const doc = new PDFDocument({ size: 'A4', layout: 'landscape' });
      const buffers: Buffer[] = [];
      
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=certificate-${certificate.id}.pdf`);
        res.send(pdfData);
      });
      
      // Certificate design
      doc.fontSize(30).text('Certificate of Completion', 100, 100, { align: 'center' });
      doc.fontSize(20).text('This certifies that', 100, 200, { align: 'center' });
      
      const user = await storage.getUser(certificate.userId);
      const course = await storage.getCourseById(certificate.courseId);
      
      doc.fontSize(24).text(`${user?.firstName} ${user?.lastName}`, 100, 250, { align: 'center' });
      doc.fontSize(20).text('has successfully completed', 100, 300, { align: 'center' });
      doc.fontSize(24).text(course?.title || 'Course', 100, 350, { align: 'center' });
      
      const issuedDate = new Date(certificate.issuedAt).toLocaleDateString();
      doc.fontSize(16).text(`Issued on: ${issuedDate}`, 100, 450, { align: 'center' });
      
      doc.end();
    } catch (error) {
      console.error("Error downloading certificate:", error);
      res.status(500).json({ message: "Failed to download certificate" });
    }
  });

  app.post('/api/certificates/generate', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { courseId } = req.body;
      
      // Check if user has completed the course
      const enrollment = await storage.getUserEnrollment(userId, courseId);
      if (!enrollment || enrollment.progress < 100) {
        return res.status(400).json({ message: "Course not completed" });
      }
      
      // Check if certificate already exists
      const existingCertificate = await storage.getUserCourseCertificate(userId, courseId);
      if (existingCertificate) {
        return res.json(existingCertificate);
      }
      
      const certificate = await storage.createCertificate({ userId, courseId });
      res.json(certificate);
    } catch (error) {
      console.error("Error generating certificate:", error);
      res.status(500).json({ message: "Failed to generate certificate" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
