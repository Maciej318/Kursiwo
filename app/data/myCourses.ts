import { courses, type Course } from './courses';

export interface EnrolledCourse {
  course: Course;
  /** Postęp w procentach (0–100). */
  progress: number;
  completedLessons: number;
  totalLessons: number;
}

/**
 * Dane demonstracyjne dla widoku „Moje kursy”.
 * Docelowo: kursy zalogowanego użytkownika pobrane z bazy danych.
 */
export const demoEnrolledCourses: EnrolledCourse[] = [
  { course: courses[0], progress: 65, completedLessons: 13, totalLessons: 20 },
  { course: courses[1], progress: 30, completedLessons: 6, totalLessons: 20 },
  { course: courses[2], progress: 10, completedLessons: 2, totalLessons: 20 },
];
