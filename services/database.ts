import { Student, Teacher, ClassEntity, AttendanceRecord, Assignment, Notification, Role, Exam, ExamSubmission, SemesterResult, JobApplication, ExamSchedule, PrepMaterial, Certificate } from '../types';

// Helper to simulate network latency
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Local Storage Helper functions
const getLS = <T>(key: string, defaultVal: T): T => {
    try {
        const item = localStorage.getItem(`ACEM_${key}`);
        return item ? JSON.parse(item) : defaultVal;
    } catch {
        return defaultVal;
    }
};

const setLS = (key: string, val: any) => {
    localStorage.setItem(`ACEM_${key}`, JSON.stringify(val));
};

// Initial Pre-seeded Data with Login Counts
const MOCK_TEACHERS: Teacher[] = [
    { id: 't1', name: 'Dr. Alan Turing', email: 'admin', password: 'admin', profilePicture: 'https://ui-avatars.com/api/?name=Alan+Turing&background=random', loginCount: 22 },
    { id: 't2', name: 'Prof. Grace Hopper', email: 'grace@acem.ac.in', password: 'admin', profilePicture: 'https://ui-avatars.com/api/?name=Grace+Hopper&background=random', loginCount: 15 }
];

const MOCK_STUDENTS: Student[] = [
    { id: 's1', name: 'Mahesh Babu', rollNo: '22691A0501', sem: '3', year: '2', branch: 'CSE', section: 'A', email: '22691A0501@acem.ac.in', password: 'pass', isFirstLogin: false, loginCount: 8 },
    { id: 's2', name: 'Allu Arjun', rollNo: '22691A0502', sem: '3', year: '2', branch: 'CSE', section: 'A', email: '22691A0502@acem.ac.in', password: 'pass', isFirstLogin: false, loginCount: 14 },
    { id: 's3', name: 'Jr NTR', rollNo: '22691A0503', sem: '3', year: '2', branch: 'CSE', section: 'A', email: '22691A0503@acem.ac.in', password: 'pass', isFirstLogin: false, loginCount: 6 },
    { id: 's4', name: 'Prabhas', rollNo: '22691A0504', sem: '3', year: '2', branch: 'CSE', section: 'A', email: '22691A0504@acem.ac.in', password: 'pass', isFirstLogin: false, loginCount: 12 }
];

const MOCK_CLASSES: ClassEntity[] = [
    { id: 'c1', name: 'CSE-A (3rd Sem)', subject: 'Database Management Systems', teacherId: 't1', studentIds: ['s1', 's2', 's3', 's4'] },
    { id: 'c2', name: 'CSE-A (3rd Sem)', subject: 'Operating Systems', teacherId: 't2', studentIds: ['s1', 's2', 's3', 's4'] }
];

const MOCK_ASSIGNMENTS: Assignment[] = [
    {
        id: 'a1',
        classId: 'c1',
        title: 'Normalization Exercise',
        description: 'Decompose the given relations into 3NF and BCNF. Submit the ER diagram along with it.',
        dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
        createdAt: new Date().toISOString()
    },
    {
        id: 'a2',
        classId: 'c1',
        title: 'SQL Join Optimization',
        description: 'Analyze query plans for nested joins and suggest indexes to improve performance.',
        dueDate: new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0],
        createdAt: new Date().toISOString()
    }
];

const MOCK_ATTENDANCE: AttendanceRecord[] = [
    { id: 'att1', classId: 'c1', date: new Date(Date.now() - 86400000).toISOString().split('T')[0], presentStudentIds: ['s1', 's2', 's4'] },
    { id: 'att2', classId: 'c1', date: new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0], presentStudentIds: ['s1', 's2', 's3', 's4'] }
];

const MOCK_RESULTS: SemesterResult[] = [
    {
        id: 'res1',
        studentId: 's1',
        semester: '1',
        sgpa: 8.4,
        cgpa: 8.4,
        publishedAt: new Date(Date.now() - 86400000 * 60).toISOString(),
        subjects: [
            { subjectName: 'Mathematics I', marksObtained: 85, maxMarks: 100, grade: 'A', credits: 4 },
            { subjectName: 'Applied Physics', marksObtained: 78, maxMarks: 100, grade: 'B', credits: 3 },
            { subjectName: 'Programming in C', marksObtained: 92, maxMarks: 100, grade: 'A+', credits: 4 }
        ]
    },
    {
        id: 'res2',
        studentId: 's2',
        semester: '1',
        sgpa: 7.9,
        cgpa: 7.9,
        publishedAt: new Date(Date.now() - 86400000 * 60).toISOString(),
        subjects: [
            { subjectName: 'Mathematics I', marksObtained: 72, maxMarks: 100, grade: 'B', credits: 4 },
            { subjectName: 'Applied Physics', marksObtained: 81, maxMarks: 100, grade: 'A', credits: 3 },
            { subjectName: 'Programming in C', marksObtained: 86, maxMarks: 100, grade: 'A', credits: 4 }
        ]
    }
];

const MOCK_NOTIFICATIONS: Notification[] = [
    { id: 'n1', userId: 's1', message: 'Welcome to Aditya College of Engineering portal!', type: 'INFO', isRead: false, createdAt: new Date().toISOString() },
    { id: 'n2', userId: 's1', message: 'New Assignment: Normalization Exercise in Database Management Systems', type: 'ASSIGNMENT', relatedId: 'a1', isRead: false, createdAt: new Date().toISOString() }
];

const MOCK_JOB_APPLICATIONS: JobApplication[] = [
    {
        id: 'ja1',
        studentId: 's1',
        teacherId: 't1',
        resumeFile: { name: 'mahesh_resume.pdf', type: 'application/pdf', data: 'JVBERi0xLjcKCjEgMCBvYmogICUgZW50cnkgcG9pbnQKPDwKICAvVHlwZSAvQ2F0YWxvZwogIC9QYWdlcyAyIDAgUgo+PgplbmRvYmoKCjIgMCBvYmogCjw8CiAgL1R5cGUgL1BhZ2VzCiAgL01lZGlhQm94IFsgMCAwIDIwMCAyMDAgXQogIC9Db3VudCAxCiAgL0tpZHMgWyAzIDAgUiBdCj4+CmVuZG9iagoKMyAwIG9iago8PAogIC9UeXBlIC9QYWdlCiAgL1BhcmVudCAyIDAgUgogIC9SZXNvdXJjZXMgPDwKICAgIC9Gb250IDw8CiAgICAgIC9FMSA0IDAgUgogICAgPj4KICA+PgogIC9Db250ZW50cyA1IDAgUgo+PgplbmRvYmoKCjQgMCBvYmoKPDwKICAvVHlwZSAvRm9udAogIC9TdWJ0eXBlIC9UeXBlMQogIC9CYXNlRm9udCAvSGVsdmV0aWNhCj4+CmVuZG9iagoKNSAwIG9iago8PAogIC9MZW5ndGggNDQKPj4Kc3RyZWFtCkJUCjcwIDUwIFRECi9FMSAxMiBUZgooSGVsbG8gV29ybGQhKSBUagpFVAplbmRzdHJlYW0KZW5kb2JqCgp4cmVmCjAgNgowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMTAgMDAwMDAgbiAKMDAwMDAwMDA2MCAwMDAwMCBuIAowMDAwMDAwMTU3IDAwMDAwIG4gCjAwMDAwMDAyNTUgMDAwMDAgbiAKMDAwMDAwMDM0MSAwMDAwMCBuIAp0cmFpbGVyCjw8CiAgL1NpemUgNgogIC9Sb290IDEgMCBSCj4+CnN0YXJ0eHJlZgo0MzYKJSVFT0YK' },
        status: 'PENDING',
        aiAnalysis: '',
        createdAt: new Date().toISOString()
    },
    {
        id: 'ja2',
        studentId: 's2',
        teacherId: 't1',
        resumeFile: { name: 'allu_resume.pdf', type: 'application/pdf', data: '' },
        status: 'SHORTLISTED',
        aiAnalysis: 'Strong candidate with good academic record.',
        createdAt: new Date(Date.now() - 86400000).toISOString()
    },
    {
        id: 'ja3',
        studentId: 's3',
        teacherId: 't2',
        resumeFile: { name: 'ntr_resume.pdf', type: 'application/pdf', data: '' },
        status: 'PENDING',
        aiAnalysis: '',
        createdAt: new Date().toISOString()
    }
];

export const Database = {
    checkConnection: async (): Promise<{ success: boolean, missingTables: boolean }> => {
        // Local database is always operational
        await delay(200);
        return { success: true, missingTables: false };
    },

    seedDatabase: async (): Promise<boolean> => {
        setLS('TEACHERS', MOCK_TEACHERS);
        setLS('STUDENTS', MOCK_STUDENTS);
        setLS('CLASSES', MOCK_CLASSES);
        setLS('ASSIGNMENTS', MOCK_ASSIGNMENTS);
        setLS('ATTENDANCE', MOCK_ATTENDANCE);
        setLS('RESULTS', MOCK_RESULTS);
        setLS('NOTIFICATIONS', MOCK_NOTIFICATIONS);
        setLS('APPLICATIONS', MOCK_JOB_APPLICATIONS);
        setLS('EXAMS', []);
        setLS('EXAM_SCHEDULES', []);
        setLS('PREP_MATERIALS', []);
        setLS('SUBMISSIONS', []);
        setLS('CERTIFICATES', []);
        return true;
    },

    login: async (identifier: string, role: Role, password?: string): Promise<{ success: boolean, user?: Student | Teacher, message?: string }> => {
        await delay(500);
        if (role === Role.STUDENT) {
            const students = getLS('STUDENTS', MOCK_STUDENTS);
            const userIdx = students.findIndex(s => s.rollNo === identifier || s.email === identifier);
            if (userIdx !== -1) {
                const user = students[userIdx];
                if (user.password === password) {
                    user.loginCount = (user.loginCount || 0) + 1;
                    students[userIdx] = user;
                    setLS('STUDENTS', students);
                    return { success: true, user };
                }
                return { success: false, message: "Incorrect password." };
            }
            return { success: false, message: "Student roll number/email not registered." };
        } else {
            const teachers = getLS('TEACHERS', MOCK_TEACHERS);
            // Handle unique faculty identifier (admin or email)
            const userIdx = teachers.findIndex(t => t.email === identifier || (identifier === 'admin' && t.email === 'admin'));
            if (userIdx !== -1) {
                const user = teachers[userIdx];
                if (user.password === password) {
                    user.loginCount = (user.loginCount || 0) + 1;
                    teachers[userIdx] = user;
                    setLS('TEACHERS', teachers);
                    return { success: true, user };
                }
                return { success: false, message: "Incorrect password." };
            }
            return { success: false, message: "Faculty member email not registered." };
        }
    },

    registerStudent: async (studentData: Omit<Student, 'id' | 'loginCount'>): Promise<{ success: boolean, student?: Student, message?: string }> => {
        await delay(500);
        const students = getLS('STUDENTS', MOCK_STUDENTS);
        
        const rollExists = students.some(s => s.rollNo.toLowerCase() === studentData.rollNo.toLowerCase());
        if (rollExists) {
            return { success: false, message: "Roll number already registered." };
        }

        const emailExists = students.some(s => s.email.toLowerCase() === studentData.email.toLowerCase());
        if (emailExists) {
            return { success: false, message: "Email already registered." };
        }

        const newStudent: Student = {
            ...studentData,
            id: `s-${Date.now()}`,
            loginCount: 0,
            isFirstLogin: false
        };

        students.push(newStudent);
        setLS('STUDENTS', students);
        return { success: true, student: newStudent };
    },

    registerTeacher: async (teacherData: Omit<Teacher, 'id' | 'loginCount'>): Promise<{ success: boolean, teacher?: Teacher, message?: string }> => {
        await delay(500);
        const teachers = getLS('TEACHERS', MOCK_TEACHERS);

        const emailExists = teachers.some(t => t.email.toLowerCase() === teacherData.email.toLowerCase());
        if (emailExists) {
            return { success: false, message: "Email already registered." };
        }

        const newTeacher: Teacher = {
            ...teacherData,
            id: `t-${Date.now()}`,
            loginCount: 0
        };

        teachers.push(newTeacher);
        setLS('TEACHERS', teachers);
        return { success: true, teacher: newTeacher };
    },

    getStudents: async (): Promise<Student[]> => {
        return getLS('STUDENTS', MOCK_STUDENTS);
    },

    getTeachers: async (): Promise<Teacher[]> => {
        return getLS('TEACHERS', MOCK_TEACHERS);
    },

    updateProfile: async (role: Role, id: string, profilePicture: string): Promise<void> => {
        if (role === Role.STUDENT) {
            const students = getLS('STUDENTS', MOCK_STUDENTS);
            const idx = students.findIndex(s => s.id === id);
            if (idx !== -1) {
                students[idx].profilePicture = profilePicture;
                setLS('STUDENTS', students);
            }
        } else {
            const teachers = getLS('TEACHERS', MOCK_TEACHERS);
            const idx = teachers.findIndex(t => t.id === id);
            if (idx !== -1) {
                teachers[idx].profilePicture = profilePicture;
                setLS('TEACHERS', teachers);
            }
        }
    },

    getClasses: async (): Promise<ClassEntity[]> => {
        return getLS('CLASSES', MOCK_CLASSES);
    },

    addClass: async (name: string, subject: string, teacherId: string, studentIds: string[] = []): Promise<void> => {
        const classes = getLS('CLASSES', MOCK_CLASSES);
        const newClass: ClassEntity = {
            id: `c-${Date.now()}`,
            name,
            subject,
            teacherId,
            studentIds
        };
        setLS('CLASSES', [...classes, newClass]);
    },

    updateClassStudents: async (classId: string, studentIds: string[]): Promise<void> => {
        const classes = getLS('CLASSES', MOCK_CLASSES);
        const idx = classes.findIndex(c => c.id === classId);
        if (idx !== -1) {
            classes[idx].studentIds = studentIds;
            setLS('CLASSES', classes);
        }
    },

    markAttendance: async (classId: string, date: string, ids: string[]): Promise<void> => {
        const att = getLS('ATTENDANCE', MOCK_ATTENDANCE);
        const existingIdx = att.findIndex(a => a.classId === classId && a.date === date);
        if (existingIdx !== -1) {
            att[existingIdx].presentStudentIds = ids;
        } else {
            att.push({
                id: `att-${Date.now()}`,
                classId,
                date,
                presentStudentIds: ids
            });
        }
        setLS('ATTENDANCE', att);
    },

    getAttendance: async (): Promise<AttendanceRecord[]> => {
        return getLS('ATTENDANCE', MOCK_ATTENDANCE);
    },

    getAssignments: async (): Promise<Assignment[]> => {
        return getLS('ASSIGNMENTS', MOCK_ASSIGNMENTS);
    },

    addAssignment: async (classId: string, title: string, description: string, dueDate: string, attachment?: any): Promise<void> => {
        const all = getLS('ASSIGNMENTS', MOCK_ASSIGNMENTS);
        all.push({
            id: `a-${Date.now()}`,
            classId,
            title,
            description,
            dueDate,
            attachment,
            createdAt: new Date().toISOString()
        });
        setLS('ASSIGNMENTS', all);
    },

    deleteAssignment: async (id: string): Promise<void> => {
        const all = getLS('ASSIGNMENTS', MOCK_ASSIGNMENTS);
        setLS('ASSIGNMENTS', all.filter(a => a.id !== id));
    },

    getExams: async (): Promise<Exam[]> => {
        return getLS('EXAMS', []);
    },

    createExam: async (examData: any): Promise<string | null> => {
        const all = getLS('EXAMS', []);
        const newExam: Exam = {
            id: `exam-${Date.now()}`,
            classId: examData.class_id,
            title: examData.title,
            durationMinutes: examData.durationMinutes,
            questions: examData.questions,
            isActive: examData.isActive ?? true,
            createdAt: new Date().toISOString()
        };
        all.push(newExam);
        setLS('EXAMS', all);
        return newExam.id;
    },

    deleteExam: async (id: string): Promise<void> => {
        const all = getLS('EXAMS', []);
        setLS('EXAMS', all.filter((e: any) => e.id !== id));
    },

    getExamSchedules: async (): Promise<ExamSchedule[]> => {
        return getLS('EXAM_SCHEDULES', []);
    },

    createExamSchedule: async (sched: any): Promise<void> => {
        const all = getLS('EXAM_SCHEDULES', []);
        all.push({
            id: `sched-${Date.now()}`,
            teacherId: sched.teacherId,
            classId: sched.classId,
            examDate: sched.examDate,
            subject: sched.subject,
            syllabusExplanation: sched.syllabusExplanation,
            examId: sched.examId,
            createdAt: new Date().toISOString()
        });
        setLS('EXAM_SCHEDULES', all);
    },

    getPrepMaterials: async (): Promise<PrepMaterial[]> => {
        return getLS('PREP_MATERIALS', []);
    },

    createPrepMaterial: async (prep: any): Promise<void> => {
        const all = getLS('PREP_MATERIALS', []);
        all.push({
            id: `prep-${Date.now()}`,
            teacherId: prep.teacherId,
            classId: prep.classId,
            title: prep.title,
            type: prep.type,
            content: prep.content,
            createdAt: new Date().toISOString()
        });
        setLS('PREP_MATERIALS', all);
    },

    deletePrepMaterial: async (id: string): Promise<void> => {
        const all = getLS('PREP_MATERIALS', []);
        setLS('PREP_MATERIALS', all.filter((p: any) => p.id !== id));
    },

    submitExam: async (sub: any): Promise<ExamSubmission> => {
        const all = getLS('SUBMISSIONS', []);
        const newSub: ExamSubmission = {
            id: `sub-${Date.now()}`,
            examId: sub.examId,
            studentId: sub.studentId,
            answers: sub.answers,
            score: sub.score,
            totalQuestions: sub.totalQuestions,
            submittedAt: new Date().toISOString()
        };
        all.push(newSub);
        setLS('SUBMISSIONS', all);
        return newSub;
    },

    getExamSubmissions: async (): Promise<ExamSubmission[]> => {
        return getLS('SUBMISSIONS', []);
    },

    getSemesterResults: async (): Promise<SemesterResult[]> => {
        return getLS('RESULTS', MOCK_RESULTS);
    },

    getJobApplications: async (): Promise<JobApplication[]> => {
        return getLS('APPLICATIONS', MOCK_JOB_APPLICATIONS);
    },

    createJobApplication: async (app: any): Promise<void> => {
        const all = getLS('APPLICATIONS', MOCK_JOB_APPLICATIONS);
        all.push({
            id: `app-${Date.now()}`,
            studentId: app.studentId,
            teacherId: app.teacherId,
            resumeFile: app.resumeFile,
            status: 'PENDING',
            aiAnalysis: '',
            createdAt: new Date().toISOString()
        });
        setLS('APPLICATIONS', all);
    },

    updateJobApplication: async (id: string, updates: any): Promise<void> => {
        const all = getLS('APPLICATIONS', MOCK_JOB_APPLICATIONS);
        const idx = all.findIndex((a: any) => a.id === id);
        if (idx !== -1) {
            if (updates.status) all[idx].status = updates.status;
            if (updates.aiAnalysis !== undefined) all[idx].aiAnalysis = updates.aiAnalysis;
            setLS('APPLICATIONS', all);
        }
    },

    getCertificates: async (): Promise<Certificate[]> => {
        return getLS('CERTIFICATES', []);
    },

    uploadCertificate: async (cert: any): Promise<void> => {
        const all = getLS('CERTIFICATES', []);
        all.push({
            id: `cert-${Date.now()}`,
            studentId: cert.studentId,
            title: cert.title,
            issuer: cert.issuer,
            issueDate: cert.issueDate,
            file: cert.file_data || cert.file,
            createdAt: new Date().toISOString()
        });
        setLS('CERTIFICATES', all);
    },

    getNotifications: async (): Promise<Notification[]> => {
        return getLS('NOTIFICATIONS', MOCK_NOTIFICATIONS);
    },

    createNotification: async (uid: string, msg: string, type: string, rid?: string) => {
        const all = getLS('NOTIFICATIONS', MOCK_NOTIFICATIONS);
        all.push({
            id: `notif-${Date.now()}`,
            userId: uid,
            message: msg,
            type: type as any,
            relatedId: rid,
            isRead: false,
            createdAt: new Date().toISOString()
        });
        setLS('NOTIFICATIONS', all);
    },

    markNotificationRead: async (id: string): Promise<void> => {
        const all = getLS('NOTIFICATIONS', MOCK_NOTIFICATIONS);
        const idx = all.findIndex((n: any) => n.id === id);
        if (idx !== -1) {
            all[idx].isRead = true;
            setLS('NOTIFICATIONS', all);
        }
    },

    getSession: () => {
        try {
            const item = localStorage.getItem('ACEM_DB_SESSION');
            return item ? JSON.parse(item) : null;
        } catch {
            return null;
        }
    },

    saveSession: (session: { id: string, role: Role } | null) => {
        localStorage.setItem('ACEM_DB_SESSION', JSON.stringify(session));
    }
};
