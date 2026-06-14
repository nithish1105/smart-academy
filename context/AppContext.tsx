
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Student, Teacher, ClassEntity, AttendanceRecord, Assignment, Role, Notification, Exam, ExamSubmission, Question, SemesterResult, SubjectResult, JobApplication, ExamSchedule, PrepMaterial, Certificate } from '../types';
import { Database } from '../services/database';
import { GoogleGenAI } from "@google/genai";

interface AppContextType {
  students: Student[];
  teachers: Teacher[];
  classes: ClassEntity[];
  attendance: AttendanceRecord[];
  assignments: Assignment[];
  notifications: Notification[];
  exams: Exam[];
  examSchedules: ExamSchedule[];
  prepMaterials: PrepMaterial[];
  submissions: ExamSubmission[];
  semesterResults: SemesterResult[];
  jobApplications: JobApplication[];
  certificates: Certificate[];
  currentUser: Student | Teacher | null;
  currentRole: Role | null;
  isLoading: boolean;
  isDbConnected: boolean;
  isTablesMissing: boolean;
  login: (id: string, role: Role, password?: string) => Promise<{ success: boolean, user?: Student | Teacher, message?: string }>;
  register: (role: Role, userData: any) => Promise<{ success: boolean, message?: string }>;
  logout: () => void;
  addClass: (name: string, subject: string, teacherId: string, initialStudentIds?: string[]) => Promise<void>;
  enrollStudentInClass: (classId: string, rollNo: string) => Promise<{ success: boolean, message: string }>;
  markAttendance: (classId: string, date: string, presentStudentIds: string[]) => Promise<boolean>;
  addAssignment: (classId: string, title: string, description: string, dueDate: string, attachment?: { name: string, type: string, data: string }) => Promise<void>;
  deleteAssignment: (id: string) => Promise<void>;
  createExam: (classId: string | null, title: string, durationMinutes: number, questions: Question[]) => Promise<string | null>;
  deleteExam: (examId: string) => Promise<void>;
  createPrepMaterial: (classId: string, title: string, type: 'QUIZ' | 'FLASHCARDS', content: any) => Promise<void>;
  generatePrepWithAI: (topic: string, type: 'QUIZ' | 'FLASHCARDS') => Promise<any>;
  deletePrepMaterial: (id: string) => Promise<void>;
  processTimetableAndPrepareExams: (teacherId: string, classId: string, timetableText: string) => Promise<{ success: boolean, message: string }>;
  submitExam: (examId: string, studentId: string, answers: Record<string, number>) => Promise<ExamSubmission>;
  submitJobApplication: (studentId: string, teacherId: string, resumeFile: { name: string, type: string, data: string }) => Promise<void>;
  updateApplicationStatus: (id: string, status: string) => Promise<void>;
  generateResumeAnalysis: (applicationId: string, resumeFile: { name: string, type: string, data: string }) => Promise<string>;
  submitResumeForAnalysis: (studentId: string, teacherId: string, file: { name: string, type: string, data: string }) => Promise<void>;
  uploadCertificate: (studentId: string, title: string, issuer: string, issueDate: string, file: { name: string, type: string, data: string }) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  getStudentAttendanceStats: (studentId: string) => { totalClasses: number; presentClasses: number; percentage: number };
  seedDatabase: () => Promise<boolean>;
  generateAssessmentFromContent: (content: any) => Promise<Question[]>;
  updateProfile: (role: Role, id: string, profilePicture: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<ClassEntity[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [examSchedules, setExamSchedules] = useState<ExamSchedule[]>([]);
  const [prepMaterials, setPrepMaterials] = useState<PrepMaterial[]>([]);
  const [submissions, setSubmissions] = useState<ExamSubmission[]>([]);
  const [semesterResults, setSemesterResults] = useState<SemesterResult[]>([]);
  const [jobApplications, setJobApplications] = useState<JobApplication[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [currentUser, setCurrentUser] = useState<Student | Teacher | null>(null);
  const [currentRole, setCurrentRole] = useState<Role | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDbConnected, setIsDbConnected] = useState(true);
  const [isTablesMissing, setIsTablesMissing] = useState(false);

  const DB = Database;

  const refreshData = async (TargetDB: any = DB) => {
    try {
      const [s, t, c, att, ass, not, ex, exSched, preps, sub, res, jobs, certs] = await Promise.all([
        TargetDB.getStudents(), TargetDB.getTeachers(), TargetDB.getClasses(),
        TargetDB.getAttendance(), TargetDB.getAssignments(), TargetDB.getNotifications(),
        TargetDB.getExams(), TargetDB.getExamSchedules(), TargetDB.getPrepMaterials(),
        TargetDB.getExamSubmissions(), TargetDB.getSemesterResults(), TargetDB.getJobApplications(),
        TargetDB.getCertificates()
      ]);
      setStudents(s); setTeachers(t); setClasses(c); setAttendance(att); setAssignments(ass);
      setNotifications(not); setExams(ex); setExamSchedules(exSched); setPrepMaterials(preps);
      setSubmissions(sub); setSemesterResults(res); setJobApplications(jobs); setCertificates(certs);
    } catch (error) { console.warn(error); }
  };

  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      const hasData = localStorage.getItem('ACEM_STUDENTS');
      if (!hasData) {
        await Database.seedDatabase();
      }

      await refreshData(Database);

      const session = Database.getSession();
      if (session) {
        const list = session.role === Role.STUDENT ? await Database.getStudents() : await Database.getTeachers();
        const user = list.find((u: any) => u.id === session.id);
        if (user) { setCurrentUser(user); setCurrentRole(session.role); }
      }
      setIsLoading(false);
    };
    init();
  }, []);

  const register = async (role: Role, userData: any) => {
    let result;
    if (role === Role.STUDENT) {
      result = await Database.registerStudent(userData);
    } else {
      result = await Database.registerTeacher(userData);
    }
    if (result.success) {
      await refreshData();
    }
    return result;
  };

  const login = async (identifier: string, role: Role, password?: string) => {
    const result = await DB.login(identifier, role, password);
    if (result.success && result.user) {
      setCurrentUser(result.user); setCurrentRole(role);
      DB.saveSession({ id: result.user.id, role });
    }
    return result;
  };

  const logout = () => { setCurrentUser(null); setCurrentRole(null); DB.saveSession(null); };

  const addClass = async (n: string, s: string, tid: string) => { await DB.addClass(n, s, tid); await refreshData(); };

  const enrollStudentInClass = async (classId: string, rollNo: string) => {
    const student = students.find(s => s.rollNo.toLowerCase() === rollNo.toLowerCase());
    if (!student) return { success: false, message: "Student roll number not found." };
    const cls = classes.find(c => c.id === classId);
    if (!cls) return { success: false, message: "Class not found." };
    if (cls.studentIds.includes(student.id)) return { success: false, message: "Student already enrolled." };
    const updatedIds = [...cls.studentIds, student.id];
    await DB.updateClassStudents(classId, updatedIds);
    await refreshData();
    return { success: true, message: `Successfully enrolled ${student.name}!` };
  };

  const markAttendance = async (cid: string, d: string, ids: string[]) => { await DB.markAttendance(cid, d, ids); await refreshData(); return true; };
  const addAssignment = async (cid: string, t: string, desc: string, due: string, att?: any) => { await DB.addAssignment(cid, t, desc, due, att); await refreshData(); };
  const deleteAssignment = async (id: string) => {
    await DB.deleteAssignment(id);
    await refreshData();
  };

  const createPrepMaterial = async (cid: string, t: string, type: 'QUIZ' | 'FLASHCARDS', content: any) => {
    if (!currentUser) return;
    await DB.createPrepMaterial({ teacherId: currentUser.id, classId: cid, title: t, type, content });
    const cls = classes.find(c => c.id === cid);
    if (cls) {
      for (const sid of cls.studentIds) {
        await DB.createNotification(sid, `New ${type} Study Material: ${t}`, "PREP");
      }
    }
    await refreshData();
  };

  const deletePrepMaterial = async (id: string) => { await DB.deletePrepMaterial(id); await refreshData(); };

  const generatePrepWithAI = async (topic: string, type: 'QUIZ' | 'FLASHCARDS') => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = type === 'QUIZ'
        ? `Generate 5 high-quality MCQs about "${topic}". Return JSON: [{"question": string, "options": string[], "answerIndex": number}]`
        : `Generate 10 insightful flashcards about "${topic}". Return JSON: [{"front": string, "back": string}]`;

      const resp = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });
      return JSON.parse(resp.text || "[]");
    } catch (e) {
      console.warn("AI unavailable, using mock data");
      if (type === 'QUIZ') {
        return [
          { question: `What is the primary concept of ${topic}? (Mock)`, options: ["Option A", "Option B", "Option C", "Option D"], answerIndex: 0 },
          { question: `Which of these relates to ${topic}? (Mock)`, options: ["X", "Y", "Z", "All"], answerIndex: 3 }
        ];
      } else {
        return [
          { front: `Concept 1 of ${topic} (Mock)`, back: "Definition 1" },
          { front: `Concept 2 of ${topic} (Mock)`, back: "Definition 2" }
        ];
      }
    }
  };

  const generateAssessmentFromContent = async (content: any): Promise<Question[]> => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const contentString = JSON.stringify(content);
      const prompt = `Create a 5-question multiple choice test to assess understanding of the following study material. 
        Material: ${contentString.substring(0, 10000)}
        Return ONLY raw JSON: [{"text": "Question Text", "options": ["Option A", "Option B", "Option C", "Option D"], "correctOptionIndex": 0}]`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });
      const qs = JSON.parse(response.text || "[]");
      return qs.map((q: any, i: number) => ({ ...q, id: `ai-q-${Date.now()}-${i}` }));
    } catch (e) {
      console.warn("AI unavailable, using mock assessment");
      return [
        { id: 'mq1', text: "Mock Question 1 based on content?", options: ["True", "False", "Maybe", "Unknown"], correctOptionIndex: 0 },
        { id: 'mq2', text: "Mock Question 2 based on content?", options: ["A", "B", "C", "D"], correctOptionIndex: 1 }
      ];
    }
  };

  const createExam = async (cid: string | null, t: string, dur: number, qs: Question[]) => {
    const id = await DB.createExam({ class_id: cid, title: t, durationMinutes: dur, questions: qs, isActive: true });
    await refreshData();
    return id;
  };

  const deleteExam = async (id: string) => {
    await DB.deleteExam(id);
    await refreshData();
  };

  const processTimetableAndPrepareExams = async (teacherId: string, classId: string, timetableText: string): Promise<{ success: boolean, message: string }> => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Analyze this college timetable excerpt: "${timetableText}". 
          Extract the subject name and an estimated exam date if mentioned, otherwise suggest one within 2 weeks. 
          Generate a 100-word syllabus breakdown.
          Generate 10 multiple choice questions based on a likely syllabus for this subject.
          Return ONLY JSON in this format: 
          {"subject": string, "examDate": string, "syllabusExplanation": string, "questions": [{"text": string, "options": string[], "correctOptionIndex": number}]}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      const result = JSON.parse(response.text || "{}");

      // Add unique IDs to questions for the UI logic
      const questionsWithIds = (result.questions || []).map((q: any, i: number) => ({
        ...q,
        id: `q-${Date.now()}-${i}`
      }));

      const examId = await DB.createExam({
        class_id: classId,
        title: `AI Assessment: ${result.subject}`,
        durationMinutes: 30,
        questions: questionsWithIds,
        isActive: true
      });

      if (examId) {
        await DB.createExamSchedule({
          teacherId,
          classId,
          examDate: result.examDate || new Date().toISOString(),
          subject: result.subject,
          syllabusExplanation: result.syllabusExplanation,
          examId
        });
        await refreshData();
        return { success: true, message: `Assessment for ${result.subject} generated and scheduled!` };
      }
      return { success: false, message: "Could not create exam entity." };
    } catch (e) {
      console.warn("AI failed, falling back to mock timetable processing");
      // Mock success fallback
      const mockSubject = "Mock Subject " + Math.floor(Math.random() * 100);
      const examId = await DB.createExam({
        class_id: classId,
        title: `AI Assessment: ${mockSubject}`,
        durationMinutes: 30,
        questions: [{ id: 'mq1', text: "Mock Question", options: ["A", "B", "C", "D"], correctOptionIndex: 0 }],
        isActive: true
      });
      if (examId) {
        await DB.createExamSchedule({
          teacherId, classId, examDate: new Date().toISOString(), subject: mockSubject, syllabusExplanation: "Mock Syllabus", examId
        });
        await refreshData();
        return { success: true, message: "Mock Assessment generated (AI Unavailable)" };
      }
      return { success: false, message: "AI processing failed. Check timetable format." };
    }
  };

  const submitExam = async (examId: string, studentId: string, answers: Record<string, number>): Promise<ExamSubmission> => {
    const exam = exams.find(e => e.id === examId);
    if (!exam) throw new Error("Exam not found");
    let score = 0;
    exam.questions.forEach(q => { if (answers[q.id] === q.correctOptionIndex) score++; });
    const sub = await DB.submitExam({ examId, studentId, answers, score, totalQuestions: exam.questions.length });
    await refreshData();
    return sub;
  };

  const submitJobApplication = async (studentId: string, teacherId: string, resumeFile: { name: string, type: string, data: string }) => {
    await DB.createJobApplication({ studentId, teacherId, resumeFile });
    await refreshData();
  };

  const updateApplicationStatus = async (id: string, status: string) => {
    await DB.updateJobApplication(id, { status });
    await refreshData();
  };

  const generateResumeAnalysis = async (applicationId: string, resumeFile: { name: string, type: string, data: string }) => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = `Act as a corporate recruiter. Analyze this resume content for a fresher Software Engineer role. 
      Provide a critical analysis in 3 bullet points, and a score out of 100.`;

    const contents: any = { parts: [{ text: prompt }] };

    if (resumeFile.data) {
      // If it's a known image or PDF type supported by inlineData
      if (resumeFile.type === 'application/pdf' || resumeFile.type.startsWith('image/')) {
        contents.parts.push({
          inlineData: {
            mimeType: resumeFile.type,
            data: resumeFile.data
          }
        });
      } else {
        try {
          const text = atob(resumeFile.data);
          contents.parts.push({ text: `Resume Content:\n${text}` });
        } catch (e) {
          contents.parts.push({ text: `[Attached file: ${resumeFile.name}]` });
        }
      }
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: contents
    });
    const analysis = response.text || "Analysis failed.";
    await DB.updateJobApplication(applicationId, { aiAnalysis: analysis });
    await refreshData();
    return analysis;
  };

  const submitResumeForAnalysis = async (studentId: string, teacherId: string, file: { name: string, type: string, data: string }) => {
    await submitJobApplication(studentId, teacherId, file);
  };

  const uploadCertificate = async (studentId: string, title: string, issuer: string, issueDate: string, file: { name: string, type: string, data: string }) => {
    try {
      await DB.uploadCertificate({ studentId, title, issuer, issueDate, file });
      await refreshData();
    } catch (error: any) {
      console.error("Upload failed:", error);
      throw error;
    }
  };

  const updateProfile = async (role: Role, id: string, profilePicture: string) => {
    await DB.updateProfile(role, id, profilePicture);
    await refreshData();
    if (currentUser && currentUser.id === id) {
      setCurrentUser({ ...currentUser, profilePicture });
    }
  };

  const markNotificationRead = async (id: string) => { await DB.markNotificationRead(id); await refreshData(); };

  const getStudentAttendanceStats = (sid: string) => {
    const studentClasses = classes.filter(c => c.studentIds.includes(sid)).map(c => c.id);
    const relevant = attendance.filter(r => studentClasses.includes(r.classId));
    if (relevant.length === 0) return { totalClasses: 0, presentClasses: 0, percentage: 0 };
    const present = relevant.filter(r => r.presentStudentIds.includes(sid)).length;
    return { totalClasses: relevant.length, presentClasses: present, percentage: Math.round((present / relevant.length) * 100) };
  };

  const seedDatabase = async () => { const s = await DB.seedDatabase(); if (s) await refreshData(); return s; };

  return (
    <AppContext.Provider value={{
      students, teachers, classes, attendance, assignments, notifications, exams, examSchedules, prepMaterials, submissions, semesterResults, jobApplications, certificates, currentUser, currentRole, isLoading, isDbConnected, isTablesMissing,
      login, register, logout, addClass, enrollStudentInClass, markAttendance, addAssignment, deleteAssignment, createExam, deleteExam, createPrepMaterial, generatePrepWithAI, deletePrepMaterial, processTimetableAndPrepareExams, submitExam, submitResumeForAnalysis, markNotificationRead, getStudentAttendanceStats, seedDatabase,
      submitJobApplication, updateApplicationStatus, generateResumeAnalysis, generateAssessmentFromContent, uploadCertificate, updateProfile
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
};
