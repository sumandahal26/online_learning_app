import {
  users,
  courses,
  lessons,
  quizzes,
  quizQuestions,
  enrollments,
  lessonProgress,
  quizAttempts,
  certificates,
  type User,
  type UpsertUser,
  type Course,
  type InsertCourse,
  type Lesson,
  type InsertLesson,
  type Quiz,
  type InsertQuiz,
  type QuizQuestion,
  type InsertQuizQuestion,
  type Enrollment,
  type InsertEnrollment,
  type LessonProgress,
  type InsertLessonProgress,
  type QuizAttempt,
  type InsertQuizAttempt,
  type Certificate,
  type InsertCertificate,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, like, sql, count } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Dashboard operations
  getUserDashboardStats(userId: string): Promise<any>;
  getUserCurrentCourses(userId: string): Promise<any[]>;

  // Course operations
  getCourses(filters?: { category?: string; level?: string; search?: string }): Promise<Course[]>;
  getCourseById(id: string): Promise<Course | undefined>;
  createCourse(course: InsertCourse): Promise<Course>;

  // Lesson operations
  getLessonById(id: string): Promise<Lesson | undefined>;
  getCourseLessonsWithProgress(courseId: string, userId: string): Promise<any[]>;
  updateLessonProgress(progress: InsertLessonProgress): Promise<LessonProgress>;

  // Enrollment operations
  enrollInCourse(enrollment: InsertEnrollment): Promise<Enrollment>;
  getUserEnrollment(userId: string, courseId: string): Promise<Enrollment | undefined>;

  // Quiz operations
  getQuizWithQuestions(quizId: string): Promise<any>;
  createQuizAttempt(attempt: InsertQuizAttempt): Promise<QuizAttempt>;

  // Certificate operations
  getUserCertificates(userId: string): Promise<Certificate[]>;
  getCertificateById(id: string): Promise<Certificate | undefined>;
  createCertificate(certificate: InsertCertificate): Promise<Certificate>;
  getUserCourseCertificate(userId: string, courseId: string): Promise<Certificate | undefined>;
}

export class DatabaseStorage implements IStorage {
  // User operations (required for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Dashboard operations
  async getUserDashboardStats(userId: string): Promise<any> {
    // Get enrollment count
    const enrollmentCount = await db
      .select({ count: count() })
      .from(enrollments)
      .where(eq(enrollments.userId, userId));

    // Get completed courses count
    const completedCount = await db
      .select({ count: count() })
      .from(enrollments)
      .where(and(
        eq(enrollments.userId, userId),
        eq(enrollments.progress, 100)
      ));

    // Get certificates count
    const certificateCount = await db
      .select({ count: count() })
      .from(certificates)
      .where(eq(certificates.userId, userId));

    return {
      enrolledCount: enrollmentCount[0]?.count || 0,
      completedCount: completedCount[0]?.count || 0,
      certificateCount: certificateCount[0]?.count || 0,
      streak: 15, // Mock streak for now
      weeklyProgress: 70,
      totalHours: 28,
      goalHours: 40,
      dailyAverage: 4,
    };
  }

  async getUserCurrentCourses(userId: string): Promise<any[]> {
    const result = await db
      .select({
        id: courses.id,
        title: courses.title,
        thumbnailUrl: courses.thumbnailUrl,
        progress: enrollments.progress,
      })
      .from(enrollments)
      .innerJoin(courses, eq(enrollments.courseId, courses.id))
      .where(and(
        eq(enrollments.userId, userId),
        sql`${enrollments.progress} < 100`
      ))
      .orderBy(desc(enrollments.enrolledAt))
      .limit(5);

    return result.map(course => ({
      ...course,
      currentLesson: "Continue where you left off",
    }));
  }

  // Course operations
  async getCourses(filters?: { category?: string; level?: string; search?: string }): Promise<Course[]> {
    let query = db.select().from(courses).where(eq(courses.isPublished, true));

    if (filters?.category) {
      query = query.where(eq(courses.category, filters.category));
    }
    if (filters?.level) {
      query = query.where(eq(courses.level, filters.level));
    }
    if (filters?.search) {
      query = query.where(like(courses.title, `%${filters.search}%`));
    }

    return await query.orderBy(desc(courses.createdAt));
  }

  async getCourseById(id: string): Promise<Course | undefined> {
    const [course] = await db.select().from(courses).where(eq(courses.id, id));
    return course;
  }

  async createCourse(courseData: InsertCourse): Promise<Course> {
    const [course] = await db.insert(courses).values(courseData).returning();
    return course;
  }

  // Lesson operations
  async getLessonById(id: string): Promise<Lesson | undefined> {
    const [lesson] = await db.select().from(lessons).where(eq(lessons.id, id));
    return lesson;
  }

  async getCourseLessonsWithProgress(courseId: string, userId: string): Promise<any[]> {
    const result = await db
      .select({
        id: lessons.id,
        courseId: lessons.courseId,
        title: lessons.title,
        description: lessons.description,
        videoUrl: lessons.videoUrl,
        duration: lessons.duration,
        orderIndex: lessons.orderIndex,
        watchedSeconds: lessonProgress.watchedSeconds,
        completed: lessonProgress.completed,
      })
      .from(lessons)
      .leftJoin(lessonProgress, and(
        eq(lessonProgress.lessonId, lessons.id),
        eq(lessonProgress.userId, userId)
      ))
      .where(eq(lessons.courseId, courseId))
      .orderBy(lessons.orderIndex);

    return result;
  }

  async updateLessonProgress(progressData: InsertLessonProgress): Promise<LessonProgress> {
    const [progress] = await db
      .insert(lessonProgress)
      .values(progressData)
      .onConflictDoUpdate({
        target: [lessonProgress.userId, lessonProgress.lessonId],
        set: {
          watchedSeconds: progressData.watchedSeconds,
          completed: progressData.completed,
          lastWatchedAt: new Date(),
        },
      })
      .returning();
    
    // Update course progress
    await this.updateCourseProgress(progressData.userId, progressData.lessonId);
    
    return progress;
  }

  private async updateCourseProgress(userId: string, lessonId: string): Promise<void> {
    // Get the course for this lesson
    const [lesson] = await db.select({ courseId: lessons.courseId }).from(lessons).where(eq(lessons.id, lessonId));
    if (!lesson) return;

    // Get total lessons and completed lessons for this course
    const totalLessons = await db
      .select({ count: count() })
      .from(lessons)
      .where(eq(lessons.courseId, lesson.courseId));

    const completedLessons = await db
      .select({ count: count() })
      .from(lessonProgress)
      .innerJoin(lessons, eq(lessonProgress.lessonId, lessons.id))
      .where(and(
        eq(lessons.courseId, lesson.courseId),
        eq(lessonProgress.userId, userId),
        eq(lessonProgress.completed, true)
      ));

    const progress = Math.round((completedLessons[0]?.count || 0) / (totalLessons[0]?.count || 1) * 100);

    // Update enrollment progress
    await db
      .update(enrollments)
      .set({ 
        progress,
        completedAt: progress === 100 ? new Date() : null,
      })
      .where(and(
        eq(enrollments.userId, userId),
        eq(enrollments.courseId, lesson.courseId)
      ));
  }

  // Enrollment operations
  async enrollInCourse(enrollmentData: InsertEnrollment): Promise<Enrollment> {
    // Check if already enrolled
    const existing = await db
      .select()
      .from(enrollments)
      .where(and(
        eq(enrollments.userId, enrollmentData.userId),
        eq(enrollments.courseId, enrollmentData.courseId)
      ));

    if (existing.length > 0) {
      return existing[0];
    }

    const [enrollment] = await db.insert(enrollments).values(enrollmentData).returning();
    return enrollment;
  }

  async getUserEnrollment(userId: string, courseId: string): Promise<Enrollment | undefined> {
    const [enrollment] = await db
      .select()
      .from(enrollments)
      .where(and(
        eq(enrollments.userId, userId),
        eq(enrollments.courseId, courseId)
      ));
    return enrollment;
  }

  // Quiz operations
  async getQuizWithQuestions(quizId: string): Promise<any> {
    const [quiz] = await db.select().from(quizzes).where(eq(quizzes.id, quizId));
    if (!quiz) return null;

    const questions = await db
      .select()
      .from(quizQuestions)
      .where(eq(quizQuestions.quizId, quizId))
      .orderBy(quizQuestions.orderIndex);

    return {
      ...quiz,
      questions,
    };
  }

  async createQuizAttempt(attemptData: InsertQuizAttempt): Promise<QuizAttempt> {
    const [attempt] = await db.insert(quizAttempts).values(attemptData).returning();
    return attempt;
  }

  // Certificate operations
  async getUserCertificates(userId: string): Promise<Certificate[]> {
    const result = await db
      .select({
        id: certificates.id,
        userId: certificates.userId,
        courseId: certificates.courseId,
        certificateUrl: certificates.certificateUrl,
        issuedAt: certificates.issuedAt,
        courseTitle: courses.title,
      })
      .from(certificates)
      .innerJoin(courses, eq(certificates.courseId, courses.id))
      .where(eq(certificates.userId, userId))
      .orderBy(desc(certificates.issuedAt));

    return result as any;
  }

  async getCertificateById(id: string): Promise<Certificate | undefined> {
    const [certificate] = await db.select().from(certificates).where(eq(certificates.id, id));
    return certificate;
  }

  async createCertificate(certificateData: InsertCertificate): Promise<Certificate> {
    const [certificate] = await db.insert(certificates).values(certificateData).returning();
    return certificate;
  }

  async getUserCourseCertificate(userId: string, courseId: string): Promise<Certificate | undefined> {
    const [certificate] = await db
      .select()
      .from(certificates)
      .where(and(
        eq(certificates.userId, userId),
        eq(certificates.courseId, courseId)
      ));
    return certificate;
  }
}

export const storage = new DatabaseStorage();
