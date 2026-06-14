
import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Teacher, ClassEntity, PrepMaterial, Student, Certificate, Role } from '../types';
import { LogOut, PlusCircle, ClipboardList, BookOpen, FileQuestion, School, Loader2, Sparkles, Send, Clock, LayoutDashboard, UserCheck, X, Check, Trash2, BrainCircuit, UserMinus, UserPlus, ChevronRight, Users, Calendar, AlertCircle, ArrowLeft, GraduationCap, History, BarChart3, Briefcase, FileText, Download, Plus, Save, Layers, Search, Mail, Hash, Trophy, Award, Camera } from 'lucide-react';

type ViewMode = 'CLASSES' | 'ATTENDANCE' | 'ASSIGNMENTS' | 'TESTS' | 'PREP_BUILDER' | 'PLACEMENTS' | 'STUDENT_SEARCH';

const TeacherDashboard: React.FC = () => {
   const { currentUser, logout, classes, addClass, enrollStudentInClass, students, teachers, markAttendance, attendance, addAssignment, deleteAssignment, assignments, createPrepMaterial, generatePrepWithAI, prepMaterials, deletePrepMaterial, processTimetableAndPrepareExams, exams, deleteExam, jobApplications, updateApplicationStatus, generateResumeAnalysis, createExam, getStudentAttendanceStats, submissions, certificates, updateProfile } = useApp();
   const teacher = currentUser as Teacher;
   const totalLogins = [...students, ...teachers].reduce((sum, u) => sum + (u.loginCount || 0), 0);
   const [activeView, setActiveView] = useState<ViewMode>('CLASSES');

   // Logic States
   const [newClassName, setNewClassName] = useState('');
   const [newClassSubject, setNewClassSubject] = useState('');
   const [selectedClassId, setSelectedClassId] = useState('');
   const [selectedClassDetail, setSelectedClassDetail] = useState<ClassEntity | null>(null);
   const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
   const [presentStudents, setPresentStudents] = useState<string[]>([]);

   // Enrollment State
   const [enrollRollNo, setEnrollRollNo] = useState('');

   // Assignment Logic
   const [assTitle, setAssTitle] = useState('');
   const [assDesc, setAssDesc] = useState('');
   const [assDate, setAssDate] = useState('');

   // Prep Logic
   const [prepType, setPrepType] = useState<'QUIZ' | 'FLASHCARDS'>('FLASHCARDS');
   const [prepTopic, setPrepTopic] = useState('');
   const [isGeneratingPrep, setIsGeneratingPrep] = useState(false);
   const [generatedContent, setGeneratedContent] = useState<any>(null);

   // Exam/Test Logic
   const [timetableText, setTimetableText] = useState('');
   const [isProcessingTimetable, setIsProcessingTimetable] = useState(false);
   const [testCreationMode, setTestCreationMode] = useState<'AI' | 'MANUAL'>('AI');

   // Manual Test State
   const [manualTitle, setManualTitle] = useState('');
   const [manualDuration, setManualDuration] = useState(30);
   const [manualQuestions, setManualQuestions] = useState<{ id: string, text: string, options: string[], correctOptionIndex: number }[]>([
      { id: 'q1', text: '', options: ['', '', '', ''], correctOptionIndex: 0 }
   ]);

   // Placement Logic
   const [isAnalyzingResume, setIsAnalyzingResume] = useState<string | null>(null);
   const [placementFilter, setPlacementFilter] = useState<'PENDING' | 'SHORTLISTED'>('PENDING');

   // Student Search Logic
   const [studentSearchQuery, setStudentSearchQuery] = useState('');
   const [selectedStudentForView, setSelectedStudentForView] = useState<Student | null>(null);

   const [notif, setNotif] = useState<{ msg: string, type: 'success' | 'error' } | null>(null);

   // Profile Update State
   const profileInputRef = useRef<HTMLInputElement>(null);
   const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

   const myClasses = classes.filter(c => c.teacherId === teacher.id);
   const myPreps = prepMaterials.filter(p => p.teacherId === teacher.id);
   const myApplications = jobApplications.filter(j => j.teacherId === teacher.id);
   const myAssignments = assignments.filter(a => myClasses.some(c => c.id === a.classId));
   const myExams = exams.filter(e => myClasses.some(c => c.id === e.classId));

   const filteredApplications = myApplications.filter(app => {
      if (placementFilter === 'PENDING') return app.status === 'PENDING' || app.status === 'REJECTED';
      return app.status === 'SHORTLISTED';
   });

   // Dynamic list of students in the currently selected class
   const currentClassStudents = students.filter(s => {
      const cls = myClasses.find(c => c.id === (selectedClassDetail?.id || selectedClassId));
      return cls?.studentIds.includes(s.id);
   });

   const filteredStudents = students.filter(s => {
      const query = (studentSearchQuery || '').toLowerCase();
      const name = (s.name || '').toLowerCase();
      const roll = (s.rollNo || '').toLowerCase();
      return name.includes(query) || roll.includes(query);
   });

   useEffect(() => { if (notif) { const t = setTimeout(() => setNotif(null), 4000); return () => clearTimeout(t); } }, [notif]);

   const handleAddClass = async () => {
      if (!newClassName || !newClassSubject) return;
      await addClass(newClassName, newClassSubject, teacher.id);
      setNewClassName(''); setNewClassSubject('');
      setNotif({ msg: 'Section Created Successfully!', type: 'success' });
   };

   const handleEnrollStudent = async () => {
      const cid = selectedClassDetail?.id || selectedClassId;
      if (!cid || !enrollRollNo) return;
      const res = await enrollStudentInClass(cid, enrollRollNo);
      setNotif({ msg: res.message, type: res.success ? 'success' : 'error' });
      if (res.success) setEnrollRollNo('');
   };

   const handleMarkAttendance = async () => {
      if (!selectedClassId) return;
      await markAttendance(selectedClassId, attendanceDate, presentStudents);
      setNotif({ msg: 'Attendance Logs Updated!', type: 'success' });
   };

   const handleAddAssignment = async () => {
      if (!selectedClassId || !assTitle || !assDate) return;
      await addAssignment(selectedClassId, assTitle, assDesc, assDate);
      setAssTitle(''); setAssDesc(''); setAssDate('');
      setNotif({ msg: 'Assignment Posted!', type: 'success' });
   };

   const handleGeneratePrep = async () => {
      if (!prepTopic) return;
      setIsGeneratingPrep(true);
      try {
         const content = await generatePrepWithAI(prepTopic, prepType);
         setGeneratedContent(content);
      } catch (e) {
         setNotif({ msg: 'AI Sync Error', type: 'error' });
      } finally { setIsGeneratingPrep(false); }
   };

   const handleTimetableProcess = async () => {
      if (!selectedClassId || !timetableText) return;
      setIsProcessingTimetable(true);
      const res = await processTimetableAndPrepareExams(teacher.id, selectedClassId, timetableText);
      setIsProcessingTimetable(false);
      setNotif({ msg: res.message, type: res.success ? 'success' : 'error' });
      if (res.success) setTimetableText('');
   };

   const handleManualTestCreate = async () => {
      if (!selectedClassId || !manualTitle || manualQuestions.length === 0) {
         setNotif({ msg: 'Please fill all test details.', type: 'error' });
         return;
      }
      const validQuestions = manualQuestions.filter(q => q.text.trim() !== '' && q.options.every(o => o.trim() !== ''));
      if (validQuestions.length === 0) {
         setNotif({ msg: 'Add at least one complete question.', type: 'error' });
         return;
      }

      const examId = await createExam(selectedClassId, manualTitle, manualDuration, validQuestions);
      if (examId) {
         setNotif({ msg: 'Test Created Successfully!', type: 'success' });
         setManualTitle('');
         setManualQuestions([{ id: `q-${Date.now()}`, text: '', options: ['', '', '', ''], correctOptionIndex: 0 }]);
      } else {
         setNotif({ msg: 'Failed to create test.', type: 'error' });
      }
   };

   const addManualQuestion = () => {
      setManualQuestions([...manualQuestions, { id: `q-${Date.now()}`, text: '', options: ['', '', '', ''], correctOptionIndex: 0 }]);
   };

   const updateManualQuestion = (idx: number, field: string, val: any) => {
      const qs = [...manualQuestions];
      if (field === 'text') qs[idx].text = val;
      if (field === 'correctOptionIndex') qs[idx].correctOptionIndex = val;
      setManualQuestions(qs);
   };

   const updateManualOption = (qIdx: number, oIdx: number, val: string) => {
      const qs = [...manualQuestions];
      qs[qIdx].options[oIdx] = val;
      setManualQuestions(qs);
   };

   const deleteManualQuestion = (idx: number) => {
      if (manualQuestions.length > 1) {
         setManualQuestions(manualQuestions.filter((_, i) => i !== idx));
      }
   };

   const handleAnalyzeResume = async (appId: string) => {
      setIsAnalyzingResume(appId);
      const app = myApplications.find(a => a.id === appId);
      if (app) {
         await generateResumeAnalysis(appId, app.resumeFile);
      }
      setIsAnalyzingResume(null);
   };

   const handleProfileUpdate = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
         const file = e.target.files[0];
         if (file.size > 500 * 1024) {
            setNotif({ msg: "Image too large. Please use an image under 500KB.", type: 'error' });
            return;
         }
         setIsUpdatingProfile(true);
         const reader = new FileReader();
         reader.onload = async (event) => {
            const base64String = event.target?.result as string;
            try {
               await updateProfile(Role.TEACHER, teacher.id, base64String);
               setNotif({ msg: "Profile updated successfully!", type: 'success' });
            } catch (error) {
               console.error(error);
               setNotif({ msg: "Failed to update profile.", type: 'error' });
            } finally {
               setIsUpdatingProfile(false);
            }
         };
         reader.readAsDataURL(file);
      }
   };

   const renderClassDetail = () => {
      if (!selectedClassDetail) return null;

      const enrolledStudents = students.filter(s => selectedClassDetail.studentIds.includes(s.id));
      const classAttendance = attendance.filter(a => a.classId === selectedClassDetail.id)
         .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      return (
         <div className="space-y-12 animate-fade-in-up">
            {/* Detail Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
               <button
                  onClick={() => setSelectedClassDetail(null)}
                  className="group flex items-center gap-3 text-slate-500 font-black uppercase tracking-widest text-[10px] bg-white border border-slate-100 px-6 py-4 rounded-2xl hover:bg-slate-50 transition-all shadow-sm w-fit"
               >
                  <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Back to Dashboard
               </button>
               <div className="text-left md:text-right">
                  <span className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.4em]">{selectedClassDetail.name}</span>
                  <h3 className="text-3xl font-black text-slate-900 tracking-tighter mt-1">{selectedClassDetail.subject}</h3>
               </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
               {/* Main Info Column */}
               <div className="lg:col-span-8 space-y-10">
                  {/* Student Roster Card */}
                  <div className="bg-white p-10 rounded-[3.5rem] shadow-sm border border-slate-100 flex flex-col">
                     <div className="flex items-center justify-between mb-10">
                        <div className="flex items-center gap-4">
                           <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl"><Users size={24} /></div>
                           <h3 className="text-xl font-black">Enrolled Students</h3>
                        </div>
                        <div className="relative group">
                           <input
                              value={enrollRollNo}
                              onChange={e => setEnrollRollNo(e.target.value)}
                              className="bg-slate-50 border-2 border-slate-100 rounded-xl px-4 py-2 text-xs font-bold outline-none focus:border-emerald-200 transition-all pr-12"
                              placeholder="Roll No"
                           />
                           <button onClick={handleEnrollStudent} className="absolute right-2 top-2 text-emerald-600 hover:text-emerald-700"><UserPlus size={16} /></button>
                        </div>
                     </div>
                     <div className="overflow-x-auto">
                        <table className="w-full text-left">
                           <thead>
                              <tr className="border-b border-slate-50">
                                 <th className="pb-5 text-[9px] font-black uppercase tracking-widest text-slate-300">Identity</th>
                                 <th className="pb-5 text-[9px] font-black uppercase tracking-widest text-slate-300">Credentials</th>
                                 <th className="pb-5 text-[9px] font-black uppercase tracking-widest text-slate-300">Presence Log</th>
                                 <th className="pb-5 text-[9px] font-black uppercase tracking-widest text-slate-300">Action</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-slate-50">
                              {enrolledStudents.map(s => {
                                 const studentAtt = classAttendance.filter(a => a.presentStudentIds.includes(s.id)).length;
                                 const totalAtt = classAttendance.length;
                                 const percentage = totalAtt > 0 ? Math.round((studentAtt / totalAtt) * 100) : 100;

                                 return (
                                    <tr key={s.id} className="group hover:bg-slate-50/50 transition-colors">
                                       <td className="py-6">
                                          <div className="flex items-center gap-4">
                                             <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-xs">
                                                {s.name.split(' ').map(n => n[0]).join('')}
                                             </div>
                                             <div>
                                                <p className="font-bold text-slate-800 text-sm leading-none">{s.name}</p>
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1.5">{s.branch} • Year {s.year}</p>
                                             </div>
                                          </div>
                                       </td>
                                       <td className="py-6">
                                          <span className="text-[10px] font-black text-slate-500 tracking-wider uppercase bg-slate-100 px-3 py-1.5 rounded-lg">{s.rollNo}</span>
                                       </td>
                                       <td className="py-6">
                                          <div className="flex items-center gap-3">
                                             <div className="flex-1 h-1.5 w-16 bg-slate-100 rounded-full overflow-hidden">
                                                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${percentage}%` }}></div>
                                             </div>
                                             <span className="text-[10px] font-black text-slate-600">{percentage}%</span>
                                          </div>
                                       </td>
                                       <td className="py-6 text-right">
                                          <button className="p-3 text-slate-300 hover:text-indigo-600 transition-colors"><BarChart3 size={18} /></button>
                                       </td>
                                    </tr>
                                 );
                              })}
                              {enrolledStudents.length === 0 && (
                                 <tr>
                                    <td colSpan={4} className="py-20 text-center text-slate-400 font-bold italic">Roster is empty. Enroll students using the box above.</td>
                                 </tr>
                              )}
                           </tbody>
                        </table>
                     </div>
                  </div>

                  {/* Attendance History Card */}
                  <div className="bg-white p-10 rounded-[3.5rem] shadow-sm border border-slate-100">
                     <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-4">
                           <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl"><History size={24} /></div>
                           <h3 className="text-xl font-black">Recent Attendance Logs</h3>
                        </div>
                        <button onClick={() => { setSelectedClassId(selectedClassDetail.id); setActiveView('ATTENDANCE'); }} className="text-[10px] font-black uppercase text-indigo-600 bg-indigo-50 px-5 py-2.5 rounded-xl hover:bg-indigo-600 hover:text-white transition-all">New Session</button>
                     </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {classAttendance.slice(0, 6).map(att => (
                           <div key={att.id} className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 flex flex-col items-center text-center group hover:bg-white hover:shadow-lg transition-all">
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">{new Date(att.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                              <div className="text-3xl font-black text-indigo-600 tracking-tighter mb-1">{att.presentStudentIds.length} <span className="text-base text-slate-300">/ {selectedClassDetail.studentIds.length}</span></div>
                              <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-lg">Success Rate: {Math.round((att.presentStudentIds.length / selectedClassDetail.studentIds.length) * 100)}%</p>
                           </div>
                        ))}
                        {classAttendance.length === 0 && <p className="col-span-full py-10 text-center text-slate-400 font-bold italic">No attendance records found for this section.</p>}
                     </div>
                  </div>
               </div>

               {/* Side Column */}
               <div className="lg:col-span-4 space-y-10">
                  <div className="bg-slate-900 p-10 rounded-[3.5rem] shadow-2xl text-white relative overflow-hidden group">
                     <div className="absolute top-0 right-0 p-10 opacity-10 group-hover:scale-125 transition-transform"><Sparkles size={140} /></div>
                     <h3 className="text-2xl font-black mb-4">Gemini Assist</h3>
                     <p className="text-slate-400 font-medium text-sm mb-10 leading-relaxed">
                        Generate an automated assessment based on this class's subject material.
                     </p>
                     <button
                        onClick={() => {
                           setSelectedClassId(selectedClassDetail.id);
                           setActiveView('TESTS');
                        }}
                        className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-2xl shadow-indigo-500/30 hover:bg-indigo-500 transition-all flex items-center justify-center gap-3"
                     >
                        Launch AI Architect <ChevronRight size={18} />
                     </button>
                  </div>
               </div>
            </div>
         </div>
      );
   };

   const renderStudentDetail = () => {
      if (!selectedStudentForView) return null;
      const stats = getStudentAttendanceStats(selectedStudentForView.id);
      const studentClasses = classes.filter(c => c.studentIds.includes(selectedStudentForView.id));
      const studentSubmissions = submissions.filter(s => s.studentId === selectedStudentForView.id);
      const studentApplications = jobApplications.filter(j => j.studentId === selectedStudentForView.id);
      const studentCertificates = certificates.filter(c => c.studentId === selectedStudentForView.id);

      return (
         <div className="space-y-12 animate-fade-in-up">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
               <button
                  onClick={() => setSelectedStudentForView(null)}
                  className="group flex items-center gap-3 text-slate-500 font-black uppercase tracking-widest text-[10px] bg-white border border-slate-100 px-6 py-4 rounded-2xl hover:bg-slate-50 transition-all shadow-sm w-fit"
               >
                  <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Back to Search
               </button>
               <div className="flex gap-3">
                  <button className="p-4 bg-white border border-slate-100 rounded-2xl text-slate-400 hover:text-indigo-600 transition-colors shadow-sm"><Mail size={20} /></button>
                  <button className="p-4 bg-white border border-slate-100 rounded-2xl text-slate-400 hover:text-emerald-600 transition-colors shadow-sm"><FileText size={20} /></button>
               </div>
            </div>

            {/* Profile Card */}
            <div className="bg-white p-12 rounded-[4rem] shadow-sm border border-slate-100 relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-12 opacity-5 scale-150 group-hover:rotate-12 transition-transform duration-700"><GraduationCap size={200} /></div>
               <div className="flex flex-col md:flex-row items-center gap-12 relative z-10">
                  <div className="w-40 h-40 bg-slate-50 rounded-[3rem] p-2 shadow-inner">
                     <img
                        src={selectedStudentForView.profilePicture || `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedStudentForView.name)}&background=random`}
                        className="w-full h-full rounded-[2.5rem] object-cover"
                        alt="Profile"
                     />
                  </div>
                  <div className="flex-1 text-center md:text-left space-y-4">
                     <div>
                        <h2 className="text-5xl font-black text-slate-900 tracking-tighter leading-none mb-2">{selectedStudentForView.name}</h2>
                        <p className="text-slate-400 font-bold uppercase tracking-[0.3em] text-xs">{selectedStudentForView.rollNo}</p>
                     </div>

                     <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                        <span className="px-6 py-3 rounded-2xl bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-widest border border-indigo-100">{selectedStudentForView.branch}</span>
                        <span className="px-6 py-3 rounded-2xl bg-slate-50 text-slate-500 text-[10px] font-black uppercase tracking-widest border border-slate-100">Year {selectedStudentForView.year}</span>
                        <span className="px-6 py-3 rounded-2xl bg-slate-50 text-slate-500 text-[10px] font-black uppercase tracking-widest border border-slate-100">Sem {selectedStudentForView.sem}</span>
                     </div>
                  </div>

                  {/* Quick Stats */}
                  <div className="flex gap-8 border-l border-slate-100 pl-8">
                     <div className="text-center">
                        <div className="text-4xl font-black text-emerald-600 mb-1">{stats.percentage}%</div>
                        <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Attendance</p>
                     </div>
                     <div className="text-center">
                        <div className="text-4xl font-black text-indigo-600 mb-1">{studentSubmissions.length}</div>
                        <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Tests Taken</p>
                     </div>
                  </div>
               </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
               {/* Enrolled Classes */}
               <div className="bg-white p-10 rounded-[3.5rem] shadow-sm border border-slate-100 h-fit">
                  <h3 className="text-xl font-black mb-8 flex items-center gap-3"><BookOpen className="text-indigo-600" /> Enrolled Sections</h3>
                  <div className="space-y-4">
                     {studentClasses.map(c => (
                        <div key={c.id} className="p-6 rounded-[2rem] border border-slate-100 bg-slate-50 flex items-center justify-between group hover:bg-white hover:shadow-lg transition-all">
                           <div>
                              <h4 className="font-black text-slate-800">{c.subject}</h4>
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{c.name}</p>
                           </div>
                           <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-indigo-600 shadow-sm"><ChevronRight size={18} /></div>
                        </div>
                     ))}
                     {studentClasses.length === 0 && <p className="text-center py-10 text-slate-400 font-bold italic">No classes enrolled.</p>}
                  </div>
               </div>

               {/* Exam Performance */}
               <div className="bg-white p-10 rounded-[3.5rem] shadow-sm border border-slate-100 h-fit">
                  <h3 className="text-xl font-black mb-8 flex items-center gap-3"><Trophy className="text-emerald-600" /> Recent Performance</h3>
                  <div className="space-y-4">
                     {studentSubmissions.map(sub => {
                        const exam = exams.find(e => e.id === sub.examId);
                        const percentage = Math.round((sub.score / sub.totalQuestions) * 100);
                        return (
                           <div key={sub.id} className="p-6 rounded-[2rem] border border-slate-100 bg-slate-50 flex items-center justify-between group hover:bg-white hover:shadow-lg transition-all">
                              <div>
                                 <h4 className="font-black text-slate-800">{exam?.title || 'Unknown Exam'}</h4>
                                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Score: {sub.score} / {sub.totalQuestions}</p>
                              </div>
                              <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${percentage >= 70 ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                                 {percentage}%
                              </div>
                           </div>
                        );
                     })}
                     {studentSubmissions.length === 0 && <p className="text-center py-10 text-slate-400 font-bold italic">No exam records found.</p>}
                  </div>
               </div>
            </div>

            {/* Placement & Career */}
            <div className="bg-white p-10 rounded-[3.5rem] shadow-sm border border-slate-100">
               <h3 className="text-xl font-black mb-8 flex items-center gap-3"><Briefcase className="text-slate-900" /> Career Trajectory</h3>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {studentApplications.map(app => {
                     const statusColors: any = {
                        PENDING: 'bg-slate-100 text-slate-500',
                        SHORTLISTED: 'bg-emerald-100 text-emerald-700',
                        REJECTED: 'bg-red-100 text-red-700',
                        EXAM_GENERATED: 'bg-indigo-100 text-indigo-700',
                        READY_FOR_INTERVIEW: 'bg-purple-100 text-purple-700',
                        FAILED_SCREENING: 'bg-orange-100 text-orange-700',
                        HIRED: 'bg-emerald-500 text-white'
                     };
                     return (
                        <div key={app.id} className="p-8 rounded-[2.5rem] border border-slate-100 bg-slate-50/50 hover:bg-white hover:shadow-xl transition-all">
                           <div className="flex justify-between items-start mb-4">
                              <FileText className="text-slate-400" size={24} />
                              <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${statusColors[app.status] || 'bg-slate-100'}`}>{app.status}</span>
                           </div>
                           <p className="font-black text-slate-800 mb-1 truncate">{app.resumeFile.name}</p>
                           <div className="flex justify-between items-center mt-2 mb-4">
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Applied: {new Date(app.createdAt).toLocaleDateString()}</p>
                              <a
                                 href={`data:${app.resumeFile.type};base64,${app.resumeFile.data}`}
                                 download={app.resumeFile.name}
                                 className="text-[10px] font-black uppercase tracking-widest text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                                 onClick={(e) => e.stopPropagation()}
                              >
                                 <Download size={12} /> View
                              </a>
                           </div>
                           {app.aiAnalysis && (
                              <div className="mt-4 p-4 bg-white rounded-2xl text-[10px] text-slate-500 border border-slate-100">
                                 <span className="block font-black text-indigo-500 uppercase tracking-widest mb-1">AI Insight</span>
                                 <p className="line-clamp-3">{app.aiAnalysis}</p>
                              </div>
                           )}
                        </div>
                     );
                  })}
                  {studentApplications.length === 0 && (
                     <div className="col-span-full py-12 text-center text-slate-400 font-bold italic border-2 border-dashed border-slate-200 rounded-[3rem]">
                        Student has not submitted any placement applications yet.
                     </div>
                  )}
               </div>
            </div>

            {/* Certificates Section */}
            <div className="bg-white p-10 rounded-[3.5rem] shadow-sm border border-slate-100">
               <h3 className="text-xl font-black mb-8 flex items-center gap-3"><Award className="text-orange-500" /> Certified Skills</h3>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {studentCertificates.map(cert => (
                     <div key={cert.id} className="p-8 rounded-[2.5rem] border border-slate-100 bg-orange-50/30 hover:bg-white hover:shadow-xl transition-all">
                        <div className="flex justify-between items-center mb-6">
                           <Award size={24} className="text-orange-600" />
                           <span className="text-[9px] font-black text-orange-800 uppercase tracking-widest bg-white/50 px-3 py-1 rounded-lg">{cert.issuer}</span>
                        </div>
                        <h4 className="font-black text-slate-900 mb-1">{cert.title}</h4>
                        <a href={`data:${cert.file.type};base64,${cert.file.data}`} download={cert.file.name} className="flex items-center justify-center gap-2 w-full py-3 bg-white text-orange-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-orange-600 hover:text-white transition-all shadow-sm">
                           <Download size={14} /> Download
                        </a>
                     </div>
                  ))}
                  {studentCertificates.length === 0 && (
                     <div className="col-span-full py-12 text-center text-slate-400 font-bold italic border-2 border-dashed border-slate-200 rounded-[3rem]">
                        No certificates uploaded by this student.
                     </div>
                  )}
               </div>
            </div>
         </div>
      );
   };

   return (
      <div className="min-h-screen bg-[#fcfdfe] flex flex-col md:flex-row font-sans selection:bg-emerald-100 selection:text-emerald-900">
         <style>{`
          .custom-scrollbar::-webkit-scrollbar { width: 8px; }
          .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
          .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(16,185,129,0.1); border-radius: 20px; }
      `}</style>

         {/* Notification Toast */}
         {notif && (
            <div className={`fixed top-10 right-10 z-[300] px-8 py-6 rounded-[2rem] shadow-2xl flex items-center gap-4 animate-fade-in-up ${notif.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-500 text-white'}`}>
               {notif.type === 'success' ? <Check size={24} /> : <AlertCircle size={24} />}
               <span className="font-black uppercase tracking-widest text-xs">{notif.msg}</span>
            </div>
         )}

         {/* Sidebar */}
         <aside className="sidebar-teacher w-full md:w-80 flex-shrink-0 flex flex-col shadow-2xl z-20 text-white m-0 md:m-8 md:rounded-[4rem] overflow-hidden bg-slate-900">
            <div className="p-12 flex flex-col items-center text-center">
               <div className="w-28 h-28 rounded-[3rem] bg-emerald-500 p-1.5 shadow-2xl mb-8 group hover:scale-105 transition-transform cursor-pointer relative" onClick={() => profileInputRef.current?.click()}>
                  {isUpdatingProfile ? (
                     <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-20 rounded-[2.5rem]"><Loader2 className="animate-spin text-white" /></div>
                  ) : null}
                  <div className="w-full h-full bg-white rounded-[2.5rem] flex items-center justify-center text-emerald-600 overflow-hidden relative">
                     {teacher.profilePicture ? (
                        <img src={teacher.profilePicture} className="w-full h-full object-cover" />
                     ) : <School size={48} />}
                     <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10">
                        <Camera className="text-white" size={24} />
                     </div>
                  </div>
                  <input ref={profileInputRef} type="file" accept="image/*" className="hidden" onChange={handleProfileUpdate} />
               </div>
               <h2 className="font-black text-2xl tracking-tighter leading-none text-white">{teacher.name}</h2>
               <p className="text-white/50 text-[10px] font-black uppercase tracking-[0.5em] mt-4">Faculty Portal</p>
            </div>

            <nav className="px-6 py-4 space-y-2 flex-1 overflow-y-auto custom-scrollbar">
               {[
                  { id: 'CLASSES', icon: LayoutDashboard, label: 'Classroom' },
                  { id: 'STUDENT_SEARCH', icon: Search, label: 'Students' },
                  { id: 'ATTENDANCE', icon: Clock, label: 'Attendance' },
                  { id: 'ASSIGNMENTS', icon: ClipboardList, label: 'Assignments' },
                  { id: 'TESTS', icon: FileQuestion, label: 'Assessments' },
                  { id: 'PREP_BUILDER', icon: Sparkles, label: 'AI Content' },
                  { id: 'PLACEMENTS', icon: Briefcase, label: 'Placements' },
               ].map(item => (
                  <button
                     key={item.id}
                     onClick={() => { setActiveView(item.id as ViewMode); setSelectedClassDetail(null); setSelectedStudentForView(null); }}
                     className={`w-full flex items-center p-5 rounded-[2rem] transition-all duration-300 font-bold text-sm ${activeView === item.id ? 'bg-emerald-600 text-white shadow-xl' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                  >
                     <item.icon size={20} className="mr-5" /> {item.label}
                  </button>
               ))}
            </nav>

            <div className="p-10">
               <button onClick={logout} className="flex items-center justify-center text-red-400 hover:text-red-300 text-[10px] font-black uppercase tracking-[0.3em] transition-all w-full p-6 rounded-[2rem] hover:bg-red-500/10 border border-white/5">
                  <LogOut size={18} className="mr-3" /> Sign Out
               </button>
            </div>
         </aside>

         {/* Main Content */}
         <main className="flex-1 overflow-y-auto p-6 md:p-16 custom-scrollbar relative">
            <header className="flex justify-between items-center mb-16 animate-fade-in-up">
               <div className="space-y-2">
                  <span className="text-[11px] font-black text-emerald-600 uppercase tracking-[0.6em] block">Academic Administration</span>
                  <h1 className="text-5xl font-black text-slate-900 tracking-tighter">
                     {selectedClassDetail ? 'Detailed View' : selectedStudentForView ? 'Student Profile' : activeView.replace('_', ' ')}
                  </h1>
               </div>
            </header>

            {/* Content Switcher */}
            {selectedClassDetail ? renderClassDetail() :
               selectedStudentForView ? renderStudentDetail() :
                  (
                     <div className="animate-fade-in-up">
                        {/* View: CLASSES */}
                        {activeView === 'CLASSES' && (
                           <div className="space-y-12">
                              {/* Login Stats Row */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                 <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                       <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl"><Star size={24} className="fill-emerald-600" /></div>
                                       <div>
                                          <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider">Your Portal Logins</h4>
                                          <p className="text-xs text-slate-400 font-medium">Logins recorded for your account</p>
                                       </div>
                                    </div>
                                    <span className="text-3xl font-black text-slate-900 tracking-tighter">{teacher.loginCount || 1}</span>
                                 </div>
                                 <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                       <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl"><Zap size={24} className="fill-indigo-600" /></div>
                                       <div>
                                          <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider">Total Portal Logins</h4>
                                          <p className="text-xs text-slate-400 font-medium">Logins recorded across all users</p>
                                       </div>
                                    </div>
                                    <span className="text-3xl font-black text-indigo-600 tracking-tighter">{totalLogins}</span>
                                 </div>
                              </div>

                              <div className="bg-slate-900 p-10 rounded-[3.5rem] shadow-xl text-white flex flex-col md:flex-row items-center justify-between gap-10">
                                 <div className="flex-1">
                                    <div className="w-16 h-16 bg-white/10 rounded-3xl flex items-center justify-center mb-6 text-emerald-400"><Plus size={32} /></div>
                                    <h3 className="text-2xl font-black mb-2">Create New Section</h3>
                                    <p className="text-slate-400 font-medium text-sm max-w-sm">Initialize a new class entity to manage students, attendance, and curriculum.</p>
                                 </div>
                                 <div className="flex flex-col gap-4 w-full md:w-auto">
                                    <input value={newClassName} onChange={e => setNewClassName(e.target.value)} placeholder="Class Name (e.g. CSE-A)" className="bg-white/5 border border-white/10 rounded-2xl px-6 py-4 font-bold text-white placeholder-slate-500 focus:bg-white/10 outline-none w-full md:w-64" />
                                    <input value={newClassSubject} onChange={e => setNewClassSubject(e.target.value)} placeholder="Subject" className="bg-white/5 border border-white/10 rounded-2xl px-6 py-4 font-bold text-white placeholder-slate-500 focus:bg-white/10 outline-none w-full md:w-64" />
                                    <button onClick={handleAddClass} className="bg-emerald-600 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-emerald-500 transition-all shadow-lg">Initialize Class</button>
                                 </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                 {myClasses.map(c => (
                                    <div key={c.id} onClick={() => setSelectedClassDetail(c)} className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100 hover:shadow-xl cursor-pointer group transition-all">
                                       <div className="flex justify-between items-start mb-10">
                                          <div className="p-5 bg-indigo-50 text-indigo-600 rounded-[2rem] group-hover:bg-indigo-600 group-hover:text-white transition-all"><BookOpen size={28} /></div>
                                          <div className="bg-slate-50 px-4 py-2 rounded-xl text-[10px] font-black text-slate-400 uppercase tracking-widest">{c.studentIds.length} Students</div>
                                       </div>
                                       <h3 className="text-2xl font-black text-slate-900 mb-1">{c.subject}</h3>
                                       <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mb-8">{c.name}</p>
                                       <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-emerald-600">
                                          Manage Section <ChevronRight size={14} />
                                       </div>
                                    </div>
                                 ))}
                              </div>
                           </div>
                        )}

                        {/* View: STUDENT_SEARCH */}
                        {activeView === 'STUDENT_SEARCH' && (
                           <div className="space-y-8">
                              <div className="bg-white p-4 rounded-[2.5rem] shadow-sm border border-slate-100 flex items-center px-8">
                                 <Search className="text-slate-300" size={24} />
                                 <input
                                    value={studentSearchQuery}
                                    onChange={e => setStudentSearchQuery(e.target.value)}
                                    className="flex-1 p-5 text-lg font-bold outline-none text-slate-700 placeholder:text-slate-300"
                                    placeholder="Search by name or roll number..."
                                 />
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                 {filteredStudents.map(s => (
                                    <div key={s.id} onClick={() => setSelectedStudentForView(s)} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 hover:shadow-xl cursor-pointer flex items-center gap-5 transition-all">
                                       <img src={s.profilePicture || `https://ui-avatars.com/api/?name=${encodeURIComponent(s.name)}`} className="w-16 h-16 rounded-2xl bg-slate-100 object-cover" />
                                       <div>
                                          <h4 className="font-black text-slate-800">{s.name}</h4>
                                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{s.rollNo}</p>
                                       </div>
                                    </div>
                                 ))}
                                 {filteredStudents.length === 0 && (
                                    <div className="col-span-full py-20 text-center flex flex-col items-center">
                                       <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mb-6"><Search size={32} /></div>
                                       <p className="text-slate-400 font-bold italic">No students matching your search.</p>
                                    </div>
                                 )}
                              </div>
                           </div>
                        )}

                        {/* View: ATTENDANCE */}
                        {activeView === 'ATTENDANCE' && (
                           <div className="max-w-4xl mx-auto bg-white p-12 rounded-[4rem] shadow-sm border border-slate-100">
                              <div className="flex flex-col gap-6 mb-10">
                                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Select Section</label>
                                 <select
                                    value={selectedClassId}
                                    onChange={e => setSelectedClassId(e.target.value)}
                                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-5 font-bold outline-none focus:border-emerald-200 text-slate-700"
                                 >
                                    <option value="">Choose Class...</option>
                                    {myClasses.map(c => <option key={c.id} value={c.id}>{c.name} - {c.subject}</option>)}
                                 </select>
                              </div>

                              {selectedClassId && (
                                 <>
                                    <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-3xl mb-10 border border-slate-100">
                                       <div className="p-4 bg-white rounded-2xl text-emerald-600 shadow-sm"><Calendar size={20} /></div>
                                       <input
                                          type="date"
                                          value={attendanceDate}
                                          onChange={e => setAttendanceDate(e.target.value)}
                                          className="bg-transparent font-bold text-lg text-slate-700 outline-none w-full"
                                       />
                                    </div>

                                    <div className="space-y-4 mb-10">
                                       <div className="flex justify-between items-center px-4">
                                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Student Roster</span>
                                          <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">{presentStudents.length} Present</span>
                                       </div>
                                       {currentClassStudents.map(s => (
                                          <div
                                             key={s.id}
                                             onClick={() => {
                                                if (presentStudents.includes(s.id)) setPresentStudents(prev => prev.filter(id => id !== s.id));
                                                else setPresentStudents(prev => [...prev, s.id]);
                                             }}
                                             className={`p-5 rounded-2xl border-2 cursor-pointer flex justify-between items-center transition-all ${presentStudents.includes(s.id) ? 'bg-emerald-50 border-emerald-500 shadow-lg scale-[1.01]' : 'bg-white border-slate-100 hover:bg-slate-50'}`}
                                          >
                                             <div className="flex items-center gap-4">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs ${presentStudents.includes(s.id) ? 'bg-emerald-200 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>{s.rollNo.slice(-3)}</div>
                                                <span className={`font-bold ${presentStudents.includes(s.id) ? 'text-emerald-900' : 'text-slate-600'}`}>{s.name}</span>
                                             </div>
                                             {presentStudents.includes(s.id) && <Check size={20} className="text-emerald-600" />}
                                          </div>
                                       ))}
                                    </div>

                                    <button onClick={handleMarkAttendance} className="w-full bg-slate-900 text-white py-6 rounded-[2rem] font-black uppercase tracking-widest text-xs hover:bg-emerald-600 transition-all shadow-xl">
                                       Submit Attendance Log
                                    </button>
                                 </>
                              )}
                           </div>
                        )}

                        {/* View: ASSIGNMENTS */}
                        {activeView === 'ASSIGNMENTS' && (
                           <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                              <div className="lg:col-span-1 space-y-8">
                                 <div className="bg-white p-10 rounded-[3.5rem] shadow-sm border border-slate-100">
                                    <h3 className="text-xl font-black mb-8 flex items-center gap-3"><PlusCircle className="text-indigo-600" /> Create Assignment</h3>
                                    <div className="space-y-5">
                                       <select
                                          value={selectedClassId}
                                          onChange={e => setSelectedClassId(e.target.value)}
                                          className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 font-bold outline-none focus:border-indigo-200 text-sm"
                                       >
                                          <option value="">Select Class...</option>
                                          {myClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                       </select>
                                       <input value={assTitle} onChange={e => setAssTitle(e.target.value)} placeholder="Title" className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 font-bold outline-none focus:border-indigo-200 text-sm" />
                                       <textarea value={assDesc} onChange={e => setAssDesc(e.target.value)} placeholder="Instructions..." className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 font-bold outline-none focus:border-indigo-200 text-sm h-32 resize-none" />
                                       <input type="date" value={assDate} onChange={e => setAssDate(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 font-bold outline-none focus:border-indigo-200 text-sm text-slate-500" />
                                       <button onClick={handleAddAssignment} className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-indigo-700 transition-all shadow-lg">Post Assignment</button>
                                    </div>
                                 </div>
                              </div>
                              <div className="lg:col-span-2 space-y-6">
                                 {myAssignments.map(a => (
                                    <div key={a.id} className="bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100 flex justify-between items-center group hover:shadow-lg transition-all">
                                       <div>
                                          <h4 className="font-black text-slate-900 text-lg mb-1">{a.title}</h4>
                                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Due: {new Date(a.dueDate).toLocaleDateString()}</p>
                                          <p className="text-sm font-bold text-slate-600 line-clamp-2 max-w-md">{a.description}</p>
                                       </div>
                                       <button onClick={() => deleteAssignment(a.id)} className="p-4 bg-red-50 text-red-400 rounded-2xl hover:bg-red-500 hover:text-white transition-all"><Trash2 size={20} /></button>
                                    </div>
                                 ))}
                              </div>
                           </div>
                        )}

                        {/* View: PREP_BUILDER */}
                        {activeView === 'PREP_BUILDER' && (
                           <div className="max-w-2xl mx-auto space-y-8">
                              <div className="bg-slate-900 p-12 rounded-[4rem] text-center text-white relative overflow-hidden">
                                 <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 pointer-events-none"></div>
                                 <Sparkles size={48} className="mx-auto mb-6 text-yellow-400 animate-pulse relative z-10" />
                                 <h2 className="text-3xl font-black mb-4 relative z-10">AI Content Generator</h2>
                                 <p className="text-slate-400 mb-10 max-w-md mx-auto relative z-10">Generate Flashcards or Quizzes instantly using our Gemini-3-Flash integration.</p>

                                 <div className="bg-white/10 p-2 rounded-[2rem] flex mb-8 backdrop-blur-sm relative z-10">
                                    <button onClick={() => setPrepType('FLASHCARDS')} className={`flex-1 py-4 rounded-[1.6rem] text-[10px] font-black uppercase tracking-widest transition-all ${prepType === 'FLASHCARDS' ? 'bg-white text-slate-900 shadow-xl' : 'text-slate-400 hover:text-white'}`}>Flashcards</button>
                                    <button onClick={() => setPrepType('QUIZ')} className={`flex-1 py-4 rounded-[1.6rem] text-[10px] font-black uppercase tracking-widest transition-all ${prepType === 'QUIZ' ? 'bg-white text-slate-900 shadow-xl' : 'text-slate-400 hover:text-white'}`}>Quiz Module</button>
                                 </div>

                                 <div className="space-y-4 relative z-10">
                                    <input value={prepTopic} onChange={e => setPrepTopic(e.target.value)} placeholder="Enter Topic (e.g. 'Thermodynamics')" className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-5 font-bold text-center text-white placeholder-slate-600 focus:bg-white/20 outline-none text-lg" />
                                    <select value={selectedClassId} onChange={e => setSelectedClassId(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-5 font-bold text-center text-white outline-none appearance-none">
                                       <option className="text-slate-900" value="">Select Target Class</option>
                                       {myClasses.map(c => <option className="text-slate-900" key={c.id} value={c.id}>{c.name}</option>)}
                                    </select>
                                    <button onClick={handleGeneratePrep} disabled={isGeneratingPrep} className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 py-6 rounded-2xl font-black uppercase tracking-widest text-xs hover:shadow-2xl hover:scale-[1.02] transition-all disabled:opacity-50">
                                       {isGeneratingPrep ? <Loader2 className="animate-spin mx-auto" /> : 'Generate Content'}
                                    </button>
                                 </div>
                              </div>

                              {generatedContent && (
                                 <div className="bg-white p-10 rounded-[3rem] shadow-xl border border-slate-100 animate-fade-in-up">
                                    <h3 className="font-black text-xl mb-4 text-emerald-600 flex items-center gap-3"><Check size={24} /> Content Ready</h3>
                                    <div className="bg-slate-50 p-6 rounded-2xl max-h-60 overflow-y-auto font-mono text-xs text-slate-600 mb-8 custom-scrollbar">
                                       {JSON.stringify(generatedContent, null, 2)}
                                    </div>
                                    <div className="flex gap-4">
                                       <button onClick={() => setGeneratedContent(null)} className="flex-1 py-4 font-black uppercase tracking-widest text-[10px] text-slate-400 hover:bg-slate-50 rounded-2xl transition-all">Discard</button>
                                       <button onClick={async () => {
                                          if (!selectedClassId) return setNotif({ msg: 'Select a class first', type: 'error' });
                                          await createPrepMaterial(selectedClassId, prepTopic, prepType, generatedContent);
                                          setGeneratedContent(null);
                                          setPrepTopic('');
                                          setNotif({ msg: 'Material Published!', type: 'success' });
                                       }} className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg hover:bg-emerald-700 transition-all">Publish to Class</button>
                                    </div>
                                 </div>
                              )}

                              <div className="space-y-4">
                                 <h3 className="font-black text-slate-900 ml-4">My Materials</h3>
                                 {myPreps.map(p => (
                                    <div key={p.id} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 flex items-center justify-between">
                                       <div className="flex items-center gap-4">
                                          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl"><Sparkles size={20} /></div>
                                          <div>
                                             <h4 className="font-bold text-slate-800">{p.title}</h4>
                                             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{p.type}</p>
                                          </div>
                                       </div>
                                       <button onClick={() => deletePrepMaterial(p.id)} className="text-slate-300 hover:text-red-500 transition-colors"><Trash2 size={18} /></button>
                                    </div>
                                 ))}
                              </div>
                           </div>
                        )}

                        {/* View: TESTS (Assessments) - Includes AI & Manual Mode */}
                        {activeView === 'TESTS' && (
                           <div className="space-y-12">
                              <div className="bg-white p-2 rounded-[2rem] flex w-fit shadow-sm border border-slate-100 mx-auto">
                                 <button onClick={() => setTestCreationMode('AI')} className={`px-10 py-4 rounded-[1.6rem] text-[10px] font-black uppercase tracking-widest transition-all ${testCreationMode === 'AI' ? 'bg-indigo-600 text-white shadow-xl' : 'text-slate-400 hover:text-indigo-600'}`}>AI Timetable Parser</button>
                                 <button onClick={() => setTestCreationMode('MANUAL')} className={`px-10 py-4 rounded-[1.6rem] text-[10px] font-black uppercase tracking-widest transition-all ${testCreationMode === 'MANUAL' ? 'bg-slate-900 text-white shadow-xl' : 'text-slate-400 hover:text-slate-900'}`}>Manual Builder</button>
                              </div>

                              {testCreationMode === 'AI' ? (
                                 <div className="bg-slate-900 p-12 rounded-[4rem] text-center text-white max-w-3xl mx-auto shadow-2xl relative overflow-hidden">
                                    <div className="relative z-10">
                                       <BrainCircuit size={48} className="mx-auto mb-6 text-indigo-400" />
                                       <h3 className="text-3xl font-black mb-4">Timetable to Test</h3>
                                       <p className="text-slate-400 mb-8 max-w-md mx-auto">Paste a timetable snippet. Our AI will extract the subject, schedule the exam, and generate a syllabus-based assessment.</p>

                                       <select value={selectedClassId} onChange={e => setSelectedClassId(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-5 mb-4 font-bold text-center text-white outline-none">
                                          <option className="text-slate-900" value="">Select Class</option>
                                          {myClasses.map(c => <option className="text-slate-900" key={c.id} value={c.id}>{c.name}</option>)}
                                       </select>
                                       <textarea value={timetableText} onChange={e => setTimetableText(e.target.value)} placeholder="Paste timetable here..." className="w-full bg-white/5 border border-white/10 rounded-2xl px-8 py-5 font-bold text-white placeholder-slate-600 focus:bg-white/20 outline-none h-40 resize-none mb-6" />
                                       <button onClick={handleTimetableProcess} disabled={isProcessingTimetable} className="w-full bg-indigo-600 py-6 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-indigo-500 transition-all shadow-xl disabled:opacity-50">
                                          {isProcessingTimetable ? <Loader2 className="animate-spin mx-auto" /> : 'Process & Schedule'}
                                       </button>
                                    </div>
                                 </div>
                              ) : (
                                 <div className="bg-white p-10 rounded-[3.5rem] shadow-sm border border-slate-100 max-w-4xl mx-auto">
                                    <h3 className="font-black text-xl mb-8 flex items-center gap-3"><FileQuestion className="text-emerald-600" /> Assessment Details</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                                       <input value={manualTitle} onChange={e => setManualTitle(e.target.value)} placeholder="Exam Title" className="bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 font-bold outline-none focus:border-emerald-200" />
                                       <select value={selectedClassId} onChange={e => setSelectedClassId(e.target.value)} className="bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 font-bold outline-none focus:border-emerald-200 text-slate-700">
                                          <option value="">Select Class</option>
                                          {myClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                       </select>
                                    </div>

                                    <div className="space-y-6 mb-10">
                                       {manualQuestions.map((q, idx) => (
                                          <div key={q.id} className="p-6 rounded-[2.5rem] border border-slate-100 bg-slate-50/50 relative group">
                                             <div className="flex justify-between items-center mb-4">
                                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Question {idx + 1}</span>
                                                <button onClick={() => deleteManualQuestion(idx)} className="text-slate-300 hover:text-red-500"><Trash2 size={16} /></button>
                                             </div>
                                             <input value={q.text} onChange={e => updateManualQuestion(idx, 'text', e.target.value)} placeholder="Question text..." className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 font-bold text-sm mb-4 outline-none focus:border-emerald-300" />
                                             <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                {q.options.map((opt, oIdx) => (
                                                   <div key={oIdx} className="flex items-center gap-2">
                                                      <button onClick={() => updateManualQuestion(idx, 'correctOptionIndex', oIdx)} className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${q.correctOptionIndex === oIdx ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 text-transparent'}`}><Check size={14} /></button>
                                                      <input value={opt} onChange={e => updateManualOption(idx, oIdx, e.target.value)} placeholder={`Option ${oIdx + 1}`} className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold outline-none focus:border-emerald-300" />
                                                   </div>
                                                ))}
                                             </div>
                                          </div>
                                       ))}
                                       <button onClick={addManualQuestion} className="w-full py-4 border-2 border-dashed border-slate-200 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-emerald-600 hover:border-emerald-200 transition-all">+ Add Question</button>
                                    </div>

                                    <button onClick={handleManualTestCreate} className="w-full bg-emerald-600 text-white py-6 rounded-[2rem] font-black uppercase tracking-widest text-xs hover:bg-emerald-700 transition-all shadow-xl">Create & Publish Test</button>
                                 </div>
                              )}

                              <div className="space-y-6 max-w-4xl mx-auto">
                                 <h3 className="font-black text-slate-900 ml-4">Active Assessments</h3>
                                 {myExams.map(e => (
                                    <div key={e.id} className="bg-white p-8 rounded-[3rem] border border-slate-100 flex justify-between items-center group hover:shadow-lg transition-all">
                                       <div>
                                          <h4 className="font-black text-lg text-slate-900">{e.title}</h4>
                                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{e.questions.length} Questions • {e.durationMinutes} Mins</p>
                                       </div>
                                       <button onClick={() => deleteExam(e.id)} className="p-4 bg-red-50 text-red-400 rounded-2xl hover:bg-red-500 hover:text-white transition-all"><Trash2 size={20} /></button>
                                    </div>
                                 ))}
                              </div>
                           </div>
                        )}
                     </div>
                  )
            }
         </main>
      </div>
   );
};

export default TeacherDashboard;
