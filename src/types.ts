
export type UserRole = 'STUDENT' | 'FACULTY' | 'PRINCIPAL' | 'STAFF' | 'HOD';

export interface Badge {
  id: string;
  name: string;
  icon: string;
  description: string;
  unlockedAt?: string;
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  phone?: string;
  avatar?: string;
  points?: number;
  streak?: number;
  badges?: Badge[];
  classId?: string;
  departmentId?: string;
  className?: string;
  departmentName?: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  facultyId: string;
  location: {
    lat: number;
    lng: number;
    name: string;
  };
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  courseId: string;
  timestamp: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE';
  gpsValidated: boolean;
  token: string;
  isOffline?: boolean;
  syncStatus?: 'PENDING' | 'SYNCED' | 'FAILED';
}

export interface Assessment {
  id: string;
  courseId: string;
  type: 'QUIZ' | 'MIDTERM' | 'LAB' | 'FINAL';
  maxMarks: number;
  weightage: number;
}

export interface Grade {
  studentId: string;
  assessmentId: string;
  marksObtained: number;
}

export interface StudentPerformance {
  studentId: string;
  name: string;
  attendancePercentage: number;
  averageGrade: number;
  trend: 'UP' | 'DOWN' | 'STABLE';
  riskScore: number; // 0-100
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  reasons: string[];
}

export interface LeaderboardEntry {
  userId: string;
  name: string;
  points: number;
  streak: number;
  rank: number;
}

export interface Message {
  id?: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp?: string;
  targetId?: string | null;
  messageType: 'GLOBAL' | 'CLASS' | 'PRIVATE';
}

export interface Quiz {
  id: string;
  courseId: string;
  title: string;
  description: string;
  questions: any[];
  dueDate: string;
}

export interface QuizResult {
  id?: string;
  quizId: string;
  studentId: string;
  score: number;
  total: number;
  timestamp: string;
}
