
import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Student, Exam, ExamSchedule, PrepMaterial, Assignment, ClassEntity, Question, Role } from '../types';
import { LogOut, LayoutDashboard, BookOpen, ClipboardList, FileQuestion, Bell, Clock, CheckCircle, ChevronRight, Zap, Trophy, Sparkles, X, Check, Award, BrainCircuit, Layers, RotateCcw, Eye, ArrowLeft, Calendar, Info, Star, AlertCircle, Briefcase, UploadCloud, FileText, Trash2, AlertTriangle, Loader2, Camera, Mail } from 'lucide-react';

type ViewMode = 'DASHBOARD' | 'CLASSES' | 'TESTS' | 'PREP_CENTER' | 'PLACEMENTS' | 'PORTFOLIO';

const StudentDashboard: React.FC = () => {
  const { currentUser, logout, classes, attendance, assignments, notifications, exams, submissions, submitExam, getStudentAttendanceStats, semesterResults, examSchedules, prepMaterials, teachers, students, submitJobApplication, jobApplications, generateAssessmentFromContent, uploadCertificate, certificates, updateProfile } = useApp();
  const student = currentUser as Student;
  const totalLogins = [...students, ...teachers].reduce((sum, u) => sum + (u.loginCount || 0), 0);
  const [activeView, setActiveView] = useState<ViewMode>('DASHBOARD');
  const [activeExamId, setActiveExamId] = useState<string | null>(null);
  const [reviewExamId, setReviewExamId] = useState<string | null>(null);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  
  const [selectedPrep, setSelectedPrep] = useState<PrepMaterial | null>(null);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // New AI Assessment State
  const [aiAssessmentQuestions, setAiAssessmentQuestions] = useState<Question[]>([]);
  const [isTakingAiAssessment, setIsTakingAiAssessment] = useState(false);
  const [aiAssessmentAnswers, setAiAssessmentAnswers] = useState<Record<string, number>>({});
  const [aiAssessmentScore, setAiAssessmentScore] = useState<{score: number, total: number, percentage: number} | null>(null);
  const [isGeneratingAssessment, setIsGeneratingAssessment] = useState(false);

  // Legacy Quiz State (for PREP types that are purely Quizzes)
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});

  const [examAnswers, setExamAnswers] = useState<Record<string, number>>({});
  const [examTimer, setExamTimer] = useState(0);
  const [warnings, setWarnings] = useState(0);
  
  // Use a ref for exam answers to access them inside the event listener closure without stale state
  const examAnswersRef = useRef(examAnswers);

  // Placement State
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [selectedFile, setSelectedFile] = useState<{name: string, type: string, data: string} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Portfolio State
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certFile, setCertFile] = useState<{name: string, type: string, data: string} | null>(null);
  const [isUploadingCert, setIsUploadingCert] = useState(false);
  const certInputRef = useRef<HTMLInputElement>(null);

  // Profile Update State
  const profileInputRef = useRef<HTMLInputElement>(null);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  const myClasses = classes.filter(c => c.studentIds.includes(student.id));
  const mySubmissions = submissions.filter(s => s.studentId === student.id);
  const myExams = exams.filter(e => !e.classId || myClasses.some(c => c.id === e.classId));
  const myPreps = prepMaterials.filter(p => p.classId && myClasses.some(c => c.id === p.classId));
  const myApplications = jobApplications.filter(j => j.studentId === student.id);
  const myCertificates = certificates.filter(c => c.studentId === student.id);
  const attendanceStats = getStudentAttendanceStats(student.id);

  // Keep ref synced with state
  useEffect(() => {
    examAnswersRef.current = examAnswers;
  }, [examAnswers]);

  useEffect(() => {
    let interval: any;
    if (activeExamId && examTimer > 0) {
      interval = setInterval(() => setExamTimer(t => t - 1), 1000);
    } else if (examTimer === 0 && activeExamId) {
      handleExamSubmit();
    }
    return () => clearInterval(interval);
  }, [activeExamId, examTimer]);

  // Tab Switching Detection
  useEffect(() => {
    if (!activeExamId) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        setWarnings(prev => {
          const next = prev + 1;
          if (next > 3) {
            // Auto-submit and terminate
            handleExamSubmit(true);
            alert("Exam Terminated: Maximum tab switch violations exceeded (3/3). Your exam has been submitted automatically.");
          } else {
            alert(`⚠️ Proctor Warning ${next}/3: Switching tabs is restricted during the assessment. Focus on the exam window.`);
          }
          return next;
        });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [activeExamId]);

  const handleExamLaunch = (exam: Exam) => {
    setActiveExamId(exam.id);
    setExamAnswers({});
    setExamTimer(exam.durationMinutes * 60);
    setWarnings(0);
  };

  const handleExamSubmit = async (isTermination = false) => {
    if (!activeExamId) return;
    try {
      await submitExam(activeExamId, student.id, examAnswersRef.current);
      setActiveExamId(null);
      if (!isTermination) {
        alert("Test Finalized Successfully!");
      }
    } catch (e) {
      console.error(e);
      alert("Communication Error. Please try again.");
    }
  };

  // AI Assessment Handlers
  const handleStartAiAssessment = async () => {
    if (!selectedPrep) return;
    setIsGeneratingAssessment(true);
    const questions = await generateAssessmentFromContent(selectedPrep.content);
    setAiAssessmentQuestions(questions);
    setIsGeneratingAssessment(false);
    setIsTakingAiAssessment(true);
    setAiAssessmentAnswers({});
    setAiAssessmentScore(null);
  };

  const submitAiAssessment = () => {
    let score = 0;
    aiAssessmentQuestions.forEach(q => {
        if (aiAssessmentAnswers[q.id] === q.correctOptionIndex) score++;
    });
    const percentage = Math.round((score / aiAssessmentQuestions.length) * 100);
    setAiAssessmentScore({ score, total: aiAssessmentQuestions.length, percentage });
    setIsTakingAiAssessment(false);
  };

  const handleRetryLearning = () => {
    setAiAssessmentScore(null);
    setAiAssessmentQuestions([]);
    setIsTakingAiAssessment(false);
    setCurrentCardIndex(0); // Reset learning
    setIsFlipped(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64String = event.target?.result as string;
        // Remove data URL prefix (e.g., "data:application/pdf;base64,")
        const base64Data = base64String.split(',')[1];
        setSelectedFile({
          name: file.name,
          type: file.type,
          data: base64Data
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCertFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // Strict size limit: 500KB
      if (file.size > 500 * 1024) {
        alert("File too large! Please upload a file smaller than 500KB. For certificates, try compressing the PDF or using a screenshot.");
        if (certInputRef.current) certInputRef.current.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const base64String = event.target?.result as string;
        const base64Data = base64String.split(',')[1];
        setCertFile({
          name: file.name,
          type: file.type,
          data: base64Data
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProfileUpdate = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 500 * 1024) {
        alert("Image too large. Please use an image under 500KB.");
        return;
      }
      setIsUpdatingProfile(true);
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64String = event.target?.result as string;
        try {
          await updateProfile(Role.STUDENT, student.id, base64String);
          alert("Profile updated successfully!");
        } catch (error) {
          console.error(error);
          alert("Failed to update profile.");
        } finally {
          setIsUpdatingProfile(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitApplication = async () => {
      if (!selectedTeacherId || !selectedFile) return;
      await submitJobApplication(student.id, selectedTeacherId, selectedFile);
      setSelectedFile(null);
      setSelectedTeacherId('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      alert("Application Submitted!");
  };

  const handleUploadCertificate = async () => {
      if (!certTitle || !certIssuer || !certFile) return;
      setIsUploadingCert(true);
      try {
        const autoDate = new Date().toISOString().split('T')[0];
        await uploadCertificate(student.id, certTitle, certIssuer, autoDate, certFile);
        setCertTitle(''); setCertIssuer(''); setCertFile(null);
        if (certInputRef.current) certInputRef.current.value = '';
        alert("Certificate Uploaded Successfully!");
      } catch (e: any) {
        console.error("Upload error:", e);
        const msg = e?.message || "Unknown error";
        alert(`Failed to upload. Error: ${msg}. \n\nEnsure your database has the 'student_certificates' table (check Login screen for SQL) and the file is under 500KB.`);
      } finally {
        setIsUploadingCert(false);
      }
  };

  const calculateQuizScore = () => {
    if (!selectedPrep) return;
    let score = 0;
    selectedPrep.content.forEach((q: any, idx: number) => {
      if (quizAnswers[idx] === q.answerIndex) score++;
    });
    setQuizScore(score);
  };

  const renderClassDetail = () => {
    const classData = myClasses.find(c => c.id === selectedClassId);
    if (!classData) return null;

    const classTeacher = teachers.find(t => t.id === classData.teacherId);
    const classAssignments = assignments.filter(a => a.classId === classData.id);
    const classExams = exams.filter(e => e.classId === classData.id);
    const classResources = myPreps.filter(p => p.classId === classData.id);

    return (
      <div className="space-y-12 animate-fade-in-up">
         {/* Header */}
         <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <button 
              onClick={() => setSelectedClassId(null)}
              className="group flex items-center gap-3 text-slate-500 font-black uppercase tracking-widest text-[10px] bg-white border border-slate-100 px-6 py-4 rounded-2xl hover:bg-slate-50 transition-all shadow-sm w-fit"
            >
              <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Back to All Classes
            </button>
            <div className="text-left md:text-right">
               <span className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.4em]">{classData.name}</span>
               <h3 className="text-3xl font-black text-slate-900 tracking-tighter mt-1">{classData.subject}</h3>
            </div>
         </div>

         {/* Teacher Info */}
         <div className="bg-white p-8 rounded-[3.5rem] shadow-sm border border-slate-100 flex flex-col md:flex-row items-center gap-8">
            <div className="w-24 h-24 rounded-[2rem] bg-indigo-50 flex items-center justify-center overflow-hidden shadow-inner border-2 border-white">
                <img 
                  src={classTeacher?.profilePicture || `https://ui-avatars.com/api/?name=${encodeURIComponent(classTeacher?.name || 'Faculty')}&background=random`} 
                  className="w-full h-full object-cover"
                  alt="Faculty"
                />
            </div>
            <div className="flex-1 text-center md:text-left">
                <h4 className="text-2xl font-black text-slate-900">{classTeacher?.name || 'Faculty Expert'}</h4>
                <div className="flex items-center justify-center md:justify-start gap-2 mt-1 text-slate-400 font-bold text-xs">
                   <Mail size={14}/> {classTeacher?.email || 'N/A'}
                </div>
            </div>
            <div className="bg-indigo-50 px-6 py-3 rounded-2xl">
               <span className="text-indigo-600 font-black text-xs uppercase tracking-widest">Course Coordinator</span>
            </div>
         </div>

         <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Assignments Column */}
            <div className="space-y-6">
                <h3 className="text-lg font-black flex items-center gap-3"><ClipboardList className="text-indigo-600"/> Assignments</h3>
                {classAssignments.map(a => (
                   <div key={a.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-all">
                      <h4 className="font-bold text-slate-800 mb-1">{a.title}</h4>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Due: {new Date(a.dueDate).toLocaleDateString()}</p>
                      <p className="text-xs text-slate-600 line-clamp-2">{a.description}</p>
                   </div>
                ))}
                {classAssignments.length === 0 && <div className="p-8 text-center text-slate-400 text-xs font-bold bg-slate-50 rounded-[2rem] border border-slate-100 italic">No active assignments</div>}
            </div>

            {/* Tests Column */}
            <div className="space-y-6">
                <h3 className="text-lg font-black flex items-center gap-3"><FileQuestion className="text-emerald-600"/> Upcoming Tests</h3>
                {classExams.map(e => (
                   <div key={e.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-all flex justify-between items-center">
                      <div>
                         <h4 className="font-bold text-slate-800">{e.title}</h4>
                         <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{e.durationMinutes} Mins • {e.questions.length} Qs</span>
                      </div>
                      <button onClick={() => handleExamLaunch(e)} className="p-3 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all"><ChevronRight size={18}/></button>
                   </div>
                ))}
                {classExams.length === 0 && <div className="p-8 text-center text-slate-400 text-xs font-bold bg-slate-50 rounded-[2rem] border border-slate-100 italic">No scheduled tests</div>}
            </div>

            {/* Resources Column */}
            <div className="space-y-6">
                <h3 className="text-lg font-black flex items-center gap-3"><Sparkles className="text-orange-500"/> Study Resources</h3>
                {classResources.map(p => (
                   <div key={p.id} onClick={() => { setSelectedPrep(p); setCurrentCardIndex(0); setIsFlipped(false); setAiAssessmentScore(null); setIsTakingAiAssessment(false); }} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-all cursor-pointer group">
                      <div className="flex items-center gap-3 mb-2">
                         <span className="p-2 bg-orange-50 text-orange-600 rounded-lg"><Zap size={14}/></span>
                         <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{p.type}</span>
                      </div>
                      <h4 className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">{p.title}</h4>
                   </div>
                ))}
                {classResources.length === 0 && <div className="p-8 text-center text-slate-400 text-xs font-bold bg-slate-50 rounded-[2rem] border border-slate-100 italic">No study materials</div>}
            </div>
         </div>
      </div>
    );
  };

  const renderPrepDetail = () => {
    if (!selectedPrep) return null;

    // View for AI Assessment Result
    if (aiAssessmentScore) {
       return (
        <div className="fixed inset-0 z-[100] bg-slate-950 flex flex-col animate-fade-in-up items-center justify-center p-6">
           <div className="bg-white p-20 rounded-[5rem] shadow-3xl border border-slate-100 text-center space-y-10 max-w-4xl w-full">
              {aiAssessmentScore.percentage < 60 ? (
                  <>
                    <div className="w-32 h-32 bg-red-50 text-red-600 rounded-[3rem] flex items-center justify-center mx-auto shadow-inner border border-red-100">
                        <RotateCcw size={56} className="animate-pulse" />
                    </div>
                    <div className="space-y-4">
                      <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Needs Improvement</h2>
                      <p className="text-slate-400 font-bold uppercase tracking-[0.4em] text-[10px]">Learning proficiency below threshold</p>
                    </div>
                    <div className="text-[100px] font-black text-red-600 tracking-tighter leading-none py-4">
                        {aiAssessmentScore.percentage}% 
                    </div>
                    <p className="text-slate-500 font-bold">You need at least 60% to master this module.</p>
                    <button onClick={handleRetryLearning} className="w-full bg-slate-900 text-white py-7 rounded-[2.5rem] font-black uppercase tracking-[0.2em] text-[10px] hover:bg-red-600 transition-all shadow-2xl">
                        Restart Learning Cycle
                    </button>
                  </>
              ) : (
                  <>
                    <div className="w-32 h-32 bg-emerald-50 text-emerald-600 rounded-[3rem] flex items-center justify-center mx-auto shadow-inner border border-emerald-100">
                        <Trophy size={56} className="animate-bounce" />
                    </div>
                    <div className="space-y-4">
                      <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Concept Mastered!</h2>
                      <p className="text-slate-400 font-bold uppercase tracking-[0.4em] text-[10px]">AI Assessment Passed</p>
                    </div>
                    <div className="text-[100px] font-black text-emerald-600 tracking-tighter leading-none py-4">
                        {aiAssessmentScore.percentage}% 
                    </div>
                    <button onClick={() => { setSelectedPrep(null); setAiAssessmentScore(null); }} className="w-full bg-emerald-600 text-white py-7 rounded-[2.5rem] font-black uppercase tracking-[0.2em] text-[10px] hover:bg-emerald-700 transition-all shadow-2xl">
                        Complete Module
                    </button>
                  </>
              )}
           </div>
        </div>
       );
    }

    // View for Taking AI Assessment
    if (isTakingAiAssessment) {
        return (
            <div className="fixed inset-0 z-[100] bg-slate-50 flex flex-col animate-fade-in-up">
                <header className="bg-white p-8 flex justify-between items-center shadow-sm">
                   <div className="flex items-center gap-4">
                      <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl"><Sparkles size={24}/></div>
                      <h2 className="font-black text-xl text-slate-900">AI Knowledge Check</h2>
                   </div>
                   <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      Question {Object.keys(aiAssessmentAnswers).length} / {aiAssessmentQuestions.length}
                   </div>
                </header>
                <div className="flex-1 overflow-y-auto p-12 flex justify-center">
                    <div className="max-w-3xl w-full space-y-12">
                        {aiAssessmentQuestions.map((q, idx) => (
                            <div key={q.id} className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
                                <h3 className="text-xl font-black text-slate-900 mb-8 flex gap-4">
                                    <span className="text-slate-300">{idx + 1}.</span> {q.text}
                                </h3>
                                <div className="space-y-3">
                                    {q.options.map((opt, oIdx) => (
                                        <button 
                                          key={oIdx}
                                          onClick={() => setAiAssessmentAnswers(prev => ({...prev, [q.id]: oIdx}))}
                                          className={`w-full p-5 rounded-2xl border-2 text-left font-bold text-sm transition-all flex justify-between items-center ${aiAssessmentAnswers[q.id] === oIdx ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-100 hover:border-slate-300'}`}
                                        >
                                            {opt}
                                            {aiAssessmentAnswers[q.id] === oIdx && <CheckCircle size={18} className="text-indigo-600"/>}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                <footer className="bg-white p-8 border-t border-slate-100 flex justify-center">
                     <button onClick={submitAiAssessment} disabled={Object.keys(aiAssessmentAnswers).length !== aiAssessmentQuestions.length} className="bg-slate-900 text-white px-16 py-5 rounded-[2rem] font-black uppercase tracking-widest text-xs hover:bg-indigo-600 disabled:opacity-50 transition-all">Submit Analysis</button>
                </footer>
            </div>
        );
    }

    return (
      <div className="fixed inset-0 z-[100] bg-slate-950 flex flex-col animate-fade-in-up">
        <header className="bg-slate-900 p-8 flex justify-between items-center border-b border-white/5">
          <div className="flex items-center gap-6 text-white">
            <button onClick={() => { setSelectedPrep(null); setQuizScore(null); setQuizAnswers({}); handleRetryLearning(); }} className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl transition-all">
              <ArrowLeft />
            </button>
            <div>
              <h2 className="font-black text-2xl tracking-tight">{selectedPrep.title}</h2>
              <p className="text-emerald-400 text-[10px] font-black uppercase tracking-[0.3em] mt-1">{selectedPrep.type} Masterclass</p>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-[#fcfdfe] p-6 md:p-12 flex items-center justify-center">
          {selectedPrep.type === 'FLASHCARDS' ? (
            <div className="max-w-xl w-full space-y-12">
              <div className="flex justify-between items-center text-slate-400 font-black text-[10px] uppercase tracking-[0.4em]">
                 <span>Learning Progress</span>
                 <span>{Math.round(((currentCardIndex + 1) / selectedPrep.content.length) * 100)}%</span>
              </div>
              
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-12">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-700 rounded-full" 
                    style={{ width: `${((currentCardIndex + 1) / selectedPrep.content.length) * 100}%` }}
                  ></div>
              </div>

              <div 
                className="perspective-1000 w-full h-[450px] cursor-pointer group"
                onClick={() => setIsFlipped(!isFlipped)}
              >
                <div className={`relative w-full h-full transition-transform duration-[800ms] transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
                  {/* Front */}
                  <div className="absolute inset-0 backface-hidden bg-white rounded-[4rem] shadow-[0_40px_80px_-20px_rgba(0,0,0,0.1)] border border-slate-100 flex flex-col items-center justify-center p-16 text-center group-hover:scale-[1.02] transition-transform">
                    <div className="p-5 bg-indigo-50 text-indigo-600 rounded-[2rem] mb-10"><BrainCircuit size={40}/></div>
                    <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.4em] mb-4">Inquiry</span>
                    <h3 className="text-4xl font-black text-slate-900 leading-tight tracking-tighter">{selectedPrep.content[currentCardIndex].front}</h3>
                    <div className="mt-12 text-indigo-400 font-bold text-[10px] uppercase tracking-widest flex items-center gap-3">
                      <RotateCcw size={14} /> Tap to reveal solution
                    </div>
                  </div>
                  {/* Back */}
                  <div className="absolute inset-0 backface-hidden rotate-y-180 bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-[4rem] shadow-3xl flex flex-col items-center justify-center p-16 text-center text-white">
                    <span className="text-[10px] font-black text-indigo-200/50 uppercase tracking-[0.4em] mb-4">Official Key</span>
                    <p className="text-3xl font-bold leading-tight tracking-tight">{selectedPrep.content[currentCardIndex].back}</p>
                    <div className="mt-12 text-white/40 font-bold text-[10px] uppercase tracking-widest flex items-center gap-3">
                      <RotateCcw size={14} /> Tap to flip back
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-6">
                 <button 
                  disabled={currentCardIndex === 0}
                  onClick={(e) => { e.stopPropagation(); setCurrentCardIndex(v => v - 1); setIsFlipped(false); }}
                  className="flex-1 bg-white border-2 border-slate-100 py-6 rounded-[2.5rem] font-black uppercase text-[10px] tracking-[0.3em] text-slate-400 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all disabled:opacity-20"
                 >Previous</button>
                 
                 {currentCardIndex === selectedPrep.content.length - 1 ? (
                    <button 
                      onClick={handleStartAiAssessment}
                      disabled={isGeneratingAssessment}
                      className="flex-1 bg-indigo-600 py-6 rounded-[2.5rem] font-black uppercase text-[10px] tracking-[0.3em] text-white shadow-2xl hover:bg-indigo-700 transition-all flex items-center justify-center gap-3"
                    >
                        {isGeneratingAssessment ? <Loader2 className="animate-spin" /> : <Sparkles />} Take Assessment
                    </button>
                 ) : (
                    <button 
                      onClick={(e) => { e.stopPropagation(); setCurrentCardIndex(v => v + 1); setIsFlipped(false); }}
                      className="flex-1 bg-slate-900 py-6 rounded-[2.5rem] font-black uppercase text-[10px] tracking-[0.3em] text-white shadow-2xl hover:bg-indigo-600 transition-all disabled:opacity-20 flex items-center justify-center gap-3"
                    >Continue <ChevronRight size={18} /></button>
                 )}
              </div>
            </div>
          ) : (
            <div className="max-w-4xl w-full space-y-12 py-12">
              {quizScore === null ? (
                <>
                  <div className="space-y-10">
                    {selectedPrep.content.map((q: any, idx: number) => (
                      <div key={idx} className="bg-white p-12 rounded-[3.5rem] shadow-[0_10px_40px_-15px_rgba(0,0,0,0.05)] border border-slate-100 animate-fade-in-up" style={{animationDelay: `${idx * 100}ms`}}>
                        <div className="flex gap-6 mb-10">
                          <span className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-[1.8rem] flex items-center justify-center font-black text-xl flex-shrink-0">{idx + 1}</span>
                          <p className="text-2xl font-black text-slate-900 leading-tight tracking-tight pt-2">{q.question}</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 ml-0 md:ml-20">
                          {q.options.map((opt: string, oIdx: number) => (
                            <button
                              key={oIdx}
                              onClick={() => setQuizAnswers(p => ({ ...p, [idx]: oIdx }))}
                              className={`p-6 rounded-[2rem] border-2 text-left font-bold text-sm transition-all flex items-center justify-between group ${quizAnswers[idx] === oIdx ? 'bg-indigo-600 border-indigo-600 text-white shadow-xl scale-[1.02]' : 'bg-slate-50 border-slate-100 text-slate-600 hover:border-indigo-200 hover:bg-white'}`}
                            >
                              <span>{opt}</span>
                              <div className={`w-6 h-6 rounded-full border-2 transition-all ${quizAnswers[idx] === oIdx ? 'bg-white border-white scale-110' : 'border-slate-200'}`}></div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <button onClick={calculateQuizScore} className="w-full bg-emerald-600 text-white py-8 rounded-[3rem] font-black uppercase tracking-[0.4em] text-xs shadow-[0_30px_60px_-15px_rgba(16,185,129,0.3)] hover:bg-emerald-700 hover:-translate-y-2 transition-all">Submit Quiz Performance</button>
                </>
              ) : (
                <div className="bg-white p-20 rounded-[5rem] shadow-3xl border border-slate-100 text-center space-y-10 animate-fade-in-up">
                   <div className="w-32 h-32 bg-emerald-50 text-emerald-600 rounded-[3rem] flex items-center justify-center mx-auto shadow-inner border border-emerald-100">
                      <Trophy size={56} className="animate-bounce" />
                   </div>
                   <div className="space-y-4">
                     <h2 className="text-5xl font-black text-slate-900 tracking-tighter">Academic Success!</h2>
                     <p className="text-slate-400 font-bold uppercase tracking-[0.4em] text-[10px]">Module Proficiency Achieved</p>
                   </div>
                   <div className="text-[120px] font-black text-indigo-600 tracking-tighter leading-none py-4">
                      {quizScore} <span className="text-3xl text-slate-200 tracking-normal font-bold">/ {selectedPrep.content.length}</span>
                   </div>
                   <div className="flex gap-4">
                     <button onClick={() => { setQuizScore(null); setQuizAnswers({}); }} className="flex-1 bg-slate-900 text-white py-7 rounded-[2.5rem] font-black uppercase tracking-[0.2em] text-[10px] hover:bg-indigo-600 transition-all shadow-2xl">Retake Assessment</button>
                     <button onClick={() => setSelectedPrep(null)} className="flex-1 bg-slate-100 text-slate-600 py-7 rounded-[2.5rem] font-black uppercase tracking-[0.2em] text-[10px] hover:bg-slate-200 transition-all">Exit Module</button>
                   </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderExamSession = () => {
    const exam = exams.find(e => e.id === activeExamId);
    if (!exam) return null;

    return (
      <div className="fixed inset-0 z-[200] bg-white flex flex-col">
        <header className="bg-slate-950 p-8 flex justify-between items-center shadow-2xl">
          <div className="flex items-center gap-6">
            <div className="w-14 h-14 bg-indigo-600 rounded-[1.8rem] flex items-center justify-center text-white shadow-2xl"><FileQuestion size={30} /></div>
            <div>
              <h2 className="text-white font-black text-2xl tracking-tight">{exam.title}</h2>
              <div className="flex items-center gap-3 mt-1">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                <p className="text-indigo-400 text-[10px] font-black uppercase tracking-[0.3em]">AI Proctor Monitoring Active</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {warnings > 0 && (
               <div className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 animate-pulse">
                  <AlertTriangle size={16} />
                  <span className="text-[10px] font-black uppercase tracking-widest">{warnings}/3 Warnings</span>
               </div>
            )}
            <div className={`px-10 py-4 rounded-[2rem] font-black text-3xl shadow-2xl transition-all ${examTimer < 60 ? 'bg-red-500 text-white animate-pulse' : 'bg-white/10 text-white'}`}>
              {Math.floor(examTimer / 60)}:{(examTimer % 60).toString().padStart(2, '0')}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 md:p-24 custom-scrollbar bg-slate-50">
          <div className="max-w-4xl mx-auto space-y-12">
            {exam.questions.map((q, idx) => (
              <div key={q.id} className="bg-white p-12 rounded-[4rem] shadow-[0_20px_60px_-20px_rgba(0,0,0,0.06)] border border-white">
                <div className="flex gap-8 mb-10">
                  <span className="w-14 h-14 bg-slate-100 text-slate-400 rounded-[1.8rem] flex items-center justify-center font-black text-xl flex-shrink-0 group-hover:bg-indigo-600 transition-all">{idx + 1}</span>
                  <p className="text-3xl font-black text-slate-900 pt-2 leading-[1.2] tracking-tight">{q.text}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pl-0 md:ml-20">
                  {q.options.map((opt, oIdx) => (
                    <button 
                      key={oIdx}
                      onClick={() => setExamAnswers(p => ({ ...p, [q.id]: oIdx }))}
                      className={`p-7 rounded-[2.5rem] border-2 text-left font-bold transition-all flex items-center justify-between ${examAnswers[q.id] === oIdx ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xl scale-[1.03]' : 'bg-slate-50 border-slate-100 text-slate-600 hover:border-indigo-200 hover:bg-white'}`}
                    >
                      <span>{opt}</span>
                      <div className={`w-6 h-6 rounded-full border-2 ${examAnswers[q.id] === oIdx ? 'bg-white border-white' : 'border-slate-200'}`}></div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <footer className="bg-white p-10 border-t border-slate-100 flex justify-center shadow-[0_-20px_50px_rgba(0,0,0,0.02)]">
           <button onClick={() => handleExamSubmit(false)} className="bg-emerald-600 text-white px-24 py-7 rounded-[3rem] font-black uppercase tracking-[0.4em] text-xs shadow-[0_25px_50px_-12px_rgba(16,185,129,0.3)] hover:bg-emerald-700 hover:-translate-y-2 active:scale-95 transition-all">
             Finalize Submission
           </button>
        </footer>
      </div>
    );
  };

  const renderExamReview = () => {
    const exam = exams.find(e => e.id === reviewExamId);
    const submission = mySubmissions.find(s => s.examId === reviewExamId);
    if (!exam || !submission) return null;

    return (
      <div className="fixed inset-0 z-[200] bg-white flex flex-col">
        <header className="bg-slate-950 p-8 flex justify-between items-center shadow-2xl">
          <div className="flex items-center gap-6">
            <button onClick={() => setReviewExamId(null)} className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl text-white transition-all">
              <ArrowLeft />
            </button>
            <div>
              <h2 className="text-white font-black text-2xl tracking-tight">Analysis: {exam.title}</h2>
              <p className="text-indigo-400 text-[10px] font-black uppercase tracking-[0.3em]">Performance Insights & Correction</p>
            </div>
          </div>
          <div className="bg-white/10 px-10 py-5 rounded-[2.5rem] text-white flex items-center gap-6 shadow-2xl">
            <div className="text-center">
              <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1">Achieved Score</p>
              <p className="text-3xl font-black">{submission.score} <span className="text-sm opacity-30">/ {exam.questions.length}</span></p>
            </div>
            <div className="w-[1px] h-10 bg-white/10"></div>
            <div className="text-center">
              <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1">Success Rate</p>
              <p className="text-3xl font-black">{Math.round((submission.score / exam.questions.length) * 100)}%</p>
            </div>
          </div>
        </header>
        
        <div className="flex-1 overflow-y-auto p-8 md:p-24 bg-slate-50 custom-scrollbar">
          <div className="max-w-4xl mx-auto space-y-12">
            {exam.questions.map((q, idx) => {
              const userAnswer = submission.answers[q.id];
              const isCorrect = userAnswer === q.correctOptionIndex;
              return (
                <div key={q.id} className={`p-12 rounded-[4rem] border-2 bg-white transition-all ${isCorrect ? 'border-emerald-100 shadow-[0_20px_60px_-15px_rgba(16,185,129,0.08)]' : 'border-red-100 shadow-[0_20px_60px_-15px_rgba(239,68,68,0.08)]'}`}>
                  <div className="flex gap-8 mb-12">
                    <span className={`w-14 h-14 rounded-[1.8rem] flex items-center justify-center font-black text-xl flex-shrink-0 shadow-inner ${isCorrect ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                      {idx + 1}
                    </span>
                    <div className="flex-1">
                      <p className="text-3xl font-black text-slate-800 leading-[1.2] tracking-tighter mb-4">{q.text}</p>
                      <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${isCorrect ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                         {isCorrect ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {isCorrect ? 'Correct Logic' : 'Improvement Needed'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pl-0 md:pl-20">
                    {q.options.map((opt, oIdx) => {
                      const isSelected = userAnswer === oIdx;
                      const isTarget = q.correctOptionIndex === oIdx;
                      
                      let containerClass = "bg-slate-50 border-slate-100 text-slate-500 opacity-60";
                      let icon = null;
                      let labelText = "";

                      if (isTarget) {
                        containerClass = "bg-emerald-500 border-emerald-500 text-white shadow-[0_15px_30px_-5px_rgba(16,185,129,0.3)] scale-[1.03] z-10 opacity-100";
                        icon = <CheckCircle size={20} className="text-white" />;
                        labelText = "Correct Solution";
                      } else if (isSelected && !isCorrect) {
                        containerClass = "bg-red-500 border-red-500 text-white shadow-[0_15px_30px_-5px_rgba(239,68,68,0.3)] scale-[1.03] z-10 opacity-100";
                        icon = <X size={20} className="text-white" />;
                        labelText = "Your Selection";
                      }

                      return (
                        <div key={oIdx} className={`p-8 rounded-[2.5rem] border-2 font-black transition-all flex flex-col gap-4 relative ${containerClass}`}>
                          <div className="flex justify-between items-center">
                            <span className="text-sm tracking-tight leading-tight">{opt}</span>
                            {icon}
                          </div>
                          {labelText && <span className="text-[9px] font-black uppercase tracking-[0.2em] opacity-70">{labelText}</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderDashboard = () => (
    <div className="space-y-12 animate-fade-in-up">
      {/* Dynamic Hero Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-gradient-to-br from-indigo-600 to-indigo-800 p-12 rounded-[4rem] text-white relative overflow-hidden group shadow-2xl shadow-indigo-200">
              <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:scale-125 transition-transform duration-1000"><Sparkles size={240} /></div>
              <div className="relative z-10 space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="bg-white/20 p-3 rounded-2xl"><Zap size={24}/></div>
                    <span className="text-[10px] font-black uppercase tracking-[0.5em] text-indigo-200">Neural Insights</span>
                  </div>
                  <h3 className="text-5xl font-black tracking-tighter leading-none">Focus on <br/> {myClasses[0]?.subject || 'Curriculum'}</h3>
                  <p className="text-indigo-100 font-medium text-lg max-w-md opacity-80">Our engine suggests prioritizing normalization models today based on your recent activity.</p>
                  <button onClick={() => setActiveView('PREP_CENTER')} className="bg-white text-indigo-600 px-10 py-5 rounded-[1.8rem] font-black uppercase tracking-widest text-[10px] shadow-2xl hover:bg-slate-50 transition-all flex items-center gap-4">Start Learning Journey <ChevronRight size={16}/></button>
              </div>
          </div>
          <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-sm flex flex-col justify-between group hover:shadow-2xl transition-all">
              <div>
                <div className="flex items-center justify-between mb-8">
                  <div className="p-5 bg-emerald-50 text-emerald-600 rounded-[1.8rem] group-hover:bg-emerald-600 group-hover:text-white transition-all"><CheckCircle size={32} /></div>
                  <span className="text-5xl font-black text-slate-800 tracking-tighter">{attendanceStats.percentage}%</span>
                </div>
                <h4 className="text-xl font-black text-slate-900 mb-2">Presence Rate</h4>
                <p className="text-slate-400 font-bold uppercase tracking-widest text-[9px]">Calculated across {attendanceStats.totalClasses} sessions</p>
              </div>
              <div className="w-full h-3 bg-slate-50 rounded-full mt-10 overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{width: `${attendanceStats.percentage}%`}}></div>
              </div>
          </div>
      </div>

      {/* Stats Bento */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {[
            { label: 'Courses', val: myClasses.length, icon: BookOpen, col: 'indigo' },
            { label: 'Tests Live', val: myExams.length, icon: FileQuestion, col: 'purple' },
            { label: 'Certificates', val: myCertificates.length, icon: Award, col: 'rose' },
            { label: 'Your Logins', val: student.loginCount || 1, icon: Star, col: 'amber' },
            { label: 'Total Portal Logins', val: totalLogins, icon: Zap, col: 'emerald' },
        ].map((stat, i) => (
            <div key={i} className="bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100 group hover:shadow-2xl hover:-translate-y-2 transition-all">
                <div className="flex items-center justify-between mb-10">
                    <div className={`p-5 rounded-[1.8rem] bg-${stat.col}-50 text-${stat.col}-600 group-hover:bg-${stat.col}-600 group-hover:text-white transition-all`}><stat.icon size={28} /></div>
                    <span className="text-4xl font-black text-slate-900 tracking-tighter">{stat.val}</span>
                </div>
                <h3 className="text-slate-400 font-bold text-[10px] uppercase tracking-[0.4em]">{stat.label}</h3>
            </div>
        ))}
      </div>
      
      <div className="grid grid-cols-1 gap-10">
          <div className="bg-slate-900 p-12 rounded-[4rem] shadow-2xl text-white relative overflow-hidden group">
             <div className="absolute top-0 right-0 p-12 opacity-5 scale-150 rotate-12 transition-transform duration-1000 group-hover:rotate-0"><BrainCircuit size={300} /></div>
             <div className="relative z-10 h-full flex flex-col justify-between">
                <div>
                   <h3 className="text-3xl font-black mb-4 tracking-tighter">Placement Intel</h3>
                   <p className="text-slate-400 font-medium text-lg leading-relaxed max-w-xs mb-10">Your current average performance places you in the <span className="text-indigo-400 font-black">Top 15%</span> for software recruitment cycles.</p>
                </div>
                <div className="bg-white/5 border border-white/10 p-8 rounded-[2.5rem]">
                   <div className="flex justify-between items-center mb-6">
                      <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">Recruitment Readiness</span>
                      <span className="text-emerald-400 font-black">82%</span>
                   </div>
                   <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full" style={{width: '82%'}}></div>
                   </div>
                </div>
             </div>
          </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#fcfdfe] flex flex-col md:flex-row font-sans selection:bg-indigo-100 selection:text-indigo-900">
      <style>{`
          .perspective-1000 { perspective: 1000px; }
          .transform-style-3d { transform-style: preserve-3d; }
          .backface-hidden { backface-visibility: hidden; }
          .rotate-y-180 { transform: rotateY(180deg); }
          .custom-scrollbar::-webkit-scrollbar { width: 8px; }
          .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
          .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(99,102,241,0.1); border-radius: 20px; }
      `}</style>

      {activeExamId && renderExamSession()}
      {reviewExamId && renderExamReview()}
      {selectedPrep && renderPrepDetail()}

      <aside className="sidebar-student w-full md:w-80 flex-shrink-0 flex flex-col shadow-2xl z-20 text-white m-0 md:m-8 md:rounded-[4rem] overflow-hidden">
        <div className="p-12 flex flex-col items-center text-center">
            <div className="relative mb-10 group cursor-pointer" onClick={() => profileInputRef.current?.click()}>
                 <div className="w-28 h-28 rounded-[3rem] p-1.5 bg-white/20 backdrop-blur-2xl shadow-2xl border border-white/30 transform transition-all duration-700 group-hover:rotate-12 group-hover:scale-110 overflow-hidden relative">
                    {isUpdatingProfile ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-20"><Loader2 className="animate-spin text-white" /></div>
                    ) : null}
                    <img src={student.profilePicture || `https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}&background=random`} className="w-full h-full rounded-[2.8rem] object-cover" />
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10">
                       <Camera className="text-white" size={24} />
                    </div>
                 </div>
                 <div className="absolute -bottom-2 -right-2 bg-white w-10 h-10 rounded-[1.2rem] shadow-2xl flex items-center justify-center border-4 border-indigo-600 animate-bounce">
                    <Star size={18} className="text-indigo-600 fill-indigo-600" />
                 </div>
                 <input ref={profileInputRef} type="file" accept="image/*" className="hidden" onChange={handleProfileUpdate} />
            </div>
            <h2 className="font-black text-2xl tracking-tighter leading-none">{student.name}</h2>
            <p className="text-white/50 text-[10px] font-black uppercase tracking-[0.5em] mt-4">{student.rollNo}</p>
        </div>
        <nav className="px-6 py-4 space-y-3 flex-1 overflow-y-auto custom-scrollbar">
          {[
            { id: 'DASHBOARD', icon: LayoutDashboard, label: 'Overview' },
            { id: 'CLASSES', icon: BookOpen, label: 'Curriculum' },
            { id: 'PREP_CENTER', icon: Sparkles, label: 'AI Study Hub' },
            { id: 'TESTS', icon: FileQuestion, label: 'Tests' },
            { id: 'PLACEMENTS', icon: Briefcase, label: 'Placements' },
            { id: 'PORTFOLIO', icon: Award, label: 'Certifications' },
          ].map(item => (
            <button key={item.id} onClick={() => { setActiveView(item.id as any); setSelectedClassId(null); }} className={`w-full flex items-center p-6 rounded-[2.2rem] transition-all duration-500 font-bold group ${activeView === item.id && !selectedClassId ? 'bg-white text-indigo-600 shadow-2xl scale-105' : 'text-white/60 hover:text-white hover:bg-white/10'}`}>
              <item.icon size={24} className={`mr-6 transition-all duration-500 group-hover:scale-125 ${activeView === item.id && !selectedClassId ? 'text-indigo-600' : 'text-white/30'}`} /> {item.label}
            </button>
          ))}
        </nav>
        <div className="p-10">
          <button onClick={logout} className="flex items-center text-white/40 hover:text-white text-[10px] font-black uppercase tracking-[0.3em] transition-all w-full p-6 rounded-[2rem] hover:bg-red-500/20 border border-white/5 group">
            <LogOut size={20} className="mr-5 transition-transform group-hover:-translate-x-1" /> Terminate Session
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6 md:p-16 custom-scrollbar relative">
        <header className="flex justify-between items-center mb-16 animate-fade-in-up">
            <div className="space-y-2">
                <span className="text-[11px] font-black text-indigo-500 uppercase tracking-[0.6em] block">Campus Central Hub</span>
                <h1 className="text-6xl font-black text-slate-900 tracking-tighter">{activeView === 'DASHBOARD' ? 'Welcome Back' : activeView.charAt(0) + activeView.slice(1).toLowerCase().replace('_',' ')}</h1>
            </div>
            <div className="hidden md:flex gap-5">
               <div className="w-14 h-14 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-colors shadow-sm cursor-pointer"><Bell size={24}/></div>
               <div className="w-14 h-14 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-colors shadow-sm cursor-pointer"><Info size={24}/></div>
            </div>
        </header>

        {activeView === 'DASHBOARD' && renderDashboard()}

        {selectedClassId ? renderClassDetail() : null}

        {activeView === 'PREP_CENTER' && !selectedClassId && (
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 animate-fade-in-up">
              {myPreps.map((p, i) => (
                <div key={p.id} onClick={() => { setSelectedPrep(p); setCurrentCardIndex(0); setIsFlipped(false); setAiAssessmentScore(null); setIsTakingAiAssessment(false); }} className="bg-white p-12 rounded-[4rem] shadow-sm border border-slate-100 hover:shadow-[0_40px_80px_-20px_rgba(0,0,0,0.1)] transition-all group cursor-pointer h-full flex flex-col transform hover:-translate-y-3" style={{animationDelay: `${i * 100}ms`}}>
                   <div className="flex justify-between items-start mb-12">
                      <div className="p-6 bg-emerald-50 text-emerald-600 rounded-[2.2rem] group-hover:bg-emerald-600 group-hover:text-white transition-all shadow-inner"><Sparkles size={36} /></div>
                      <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-300 bg-slate-50 px-4 py-2 rounded-xl">{p.type}</span>
                   </div>
                   <h3 className="text-3xl font-black text-slate-900 mb-4 tracking-tight leading-tight">{p.title}</h3>
                   <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-12">Focus: {myClasses.find(c => c.id === p.classId)?.subject || 'Advanced Engineering'}</p>
                   <div className="mt-auto flex items-center justify-between py-6 border-t border-slate-50">
                      <span className="text-[10px] font-black uppercase text-indigo-500 tracking-widest">{p.content.length} High-Res Units</span>
                      <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-indigo-600 group-hover:text-white transition-all"><ChevronRight size={18} /></div>
                   </div>
                </div>
              ))}
              {myPreps.length === 0 && (
                <div className="col-span-full py-40 flex flex-col items-center text-center space-y-6">
                    <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center text-slate-200"><BrainCircuit size={48} /></div>
                    <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-xs">Waiting for faculty to publish AI modules...</p>
                </div>
              )}
           </div>
        )}

        {activeView === 'TESTS' && !selectedClassId && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 animate-fade-in-up">
            {myExams.map((e, i) => {
              const sub = mySubmissions.find(s => s.examId === e.id);
              return (
                <div key={e.id} className="bg-white p-12 rounded-[4rem] shadow-sm border border-slate-100 hover:shadow-[0_40px_80px_-20px_rgba(0,0,0,0.12)] transition-all flex flex-col h-full group transform hover:-translate-y-3" style={{animationDelay: `${i * 100}ms`}}>
                  <div className="flex justify-between items-start mb-12">
                    <div className="p-6 bg-indigo-50 text-indigo-600 rounded-[2.2rem] group-hover:bg-indigo-600 group-hover:text-white transition-all"><FileQuestion size={36} /></div>
                    {sub && <div className="px-5 py-2.5 bg-emerald-500 text-white text-[10px] font-black rounded-2xl uppercase tracking-[0.3em] shadow-xl shadow-emerald-500/20">Archived</div>}
                  </div>
                  <h4 className="text-3xl font-black text-slate-900 mb-3 tracking-tighter leading-none">{e.title}</h4>
                  <div className="flex items-center gap-5 text-slate-400 font-bold text-xs mb-12">
                     <div className="flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-xl"><Clock size={16} /> <span>{e.durationMinutes}m Session</span></div>
                     <div className="flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-xl"><span>{e.questions.length} Units</span></div>
                  </div>
                  <div className="mt-auto pt-4">
                    {sub ? (
                      <div className="space-y-4">
                        <div className="bg-slate-50 p-6 rounded-[2.2rem] flex items-center justify-between border border-slate-100 shadow-inner">
                           <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Achieved Score</span>
                           <span className="text-3xl font-black text-indigo-600 tracking-tighter">{sub.score} <span className="text-base text-slate-200">/ {e.questions.length}</span></span>
                        </div>
                        <button onClick={() => setReviewExamId(e.id)} className="w-full py-5 text-indigo-600 font-black text-[10px] uppercase tracking-[0.3em] hover:bg-indigo-50 rounded-[1.8rem] transition-all flex items-center justify-center gap-3">
                           <Eye size={18} /> Analysis Report
                        </button>
                      </div>
                    ) : (
                      <button onClick={() => handleExamLaunch(e)} className="w-full bg-slate-900 text-white py-6 rounded-[2.2rem] font-black uppercase tracking-[0.4em] text-[11px] hover:bg-indigo-600 transition-all flex items-center justify-center gap-4 shadow-2xl">
                         Launch Assessment <ChevronRight size={20} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeView === 'CLASSES' && !selectedClassId && (
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 animate-fade-in-up">
              {myClasses.map((c, i) => (
                <div key={c.id} onClick={() => setSelectedClassId(c.id)} className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-sm hover:shadow-[0_40px_80px_-20px_rgba(0,0,0,0.1)] transition-all group cursor-pointer transform hover:-translate-y-3" style={{animationDelay: `${i * 100}ms`}}>
                   <div className="w-20 h-20 bg-slate-50 text-slate-400 rounded-[2.5rem] flex items-center justify-center mb-12 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-inner"><BookOpen size={36}/></div>
                   <h3 className="text-3xl font-black text-slate-900 mb-2 tracking-tighter">{c.subject}</h3>
                   <p className="text-slate-400 font-bold uppercase tracking-[0.3em] text-[10px] mb-10">{c.name}</p>
                   <div className="flex items-center gap-4 py-5 border-t border-slate-50">
                      <div className="w-12 h-12 rounded-full bg-indigo-50 border-4 border-white shadow-xl flex items-center justify-center text-xs font-black text-indigo-600">FA</div>
                      <div className="flex-1">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block">Assigned Mentor</span>
                        <span className="text-xs font-bold text-slate-600">Faculty Expert</span>
                      </div>
                      <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-200 group-hover:text-indigo-400 transition-colors"><ChevronRight size={20}/></div>
                   </div>
                </div>
              ))}
           </div>
        )}

        {activeView === 'PLACEMENTS' && !selectedClassId && (
           <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 animate-fade-in-up">
              {/* Existing Placements Content */}
              <div className="lg:col-span-1 bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm h-fit">
                 <h3 className="text-xl font-black mb-8 flex items-center gap-3 text-emerald-600"><Briefcase size={22} /> Career Desk</h3>
                 <div className="space-y-6">
                    <select value={selectedTeacherId} onChange={e => setSelectedTeacherId(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-5 font-bold outline-none focus:border-emerald-200">
                       <option value="">Select Coordinator...</option>
                       {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                    
                    <div className={`relative w-full h-48 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-3 transition-all ${selectedFile ? 'border-emerald-500 bg-emerald-50/30' : 'border-slate-200 hover:border-emerald-300 bg-slate-50'}`}>
                       <input 
                         ref={fileInputRef}
                         type="file" 
                         accept=".pdf,.doc,.docx"
                         onChange={handleFileSelect}
                         className="absolute inset-0 opacity-0 cursor-pointer"
                       />
                       {selectedFile ? (
                         <>
                           <div className="p-4 bg-white rounded-2xl shadow-sm text-emerald-600"><FileText size={28}/></div>
                           <p className="text-xs font-black text-slate-700 max-w-[80%] truncate">{selectedFile.name}</p>
                           <button onClick={(e) => { e.preventDefault(); setSelectedFile(null); if(fileInputRef.current) fileInputRef.current.value=''; }} className="text-[10px] font-bold text-red-500 hover:text-red-700 z-10 flex items-center gap-1"><Trash2 size={12}/> Remove</button>
                         </>
                       ) : (
                         <>
                           <div className="p-4 bg-white rounded-2xl shadow-sm text-slate-300"><UploadCloud size={28}/></div>
                           <p className="text-xs font-bold text-slate-400">Upload Resume (PDF/Word)</p>
                           <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Max 5MB</p>
                         </>
                       )}
                    </div>

                    <button onClick={handleSubmitApplication} disabled={!selectedTeacherId || !selectedFile} className="w-full bg-slate-900 text-white py-6 rounded-2xl font-black uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-xl disabled:opacity-50">Submit Application</button>
                 </div>
              </div>

              <div className="lg:col-span-2 space-y-8">
                 <h3 className="text-xl font-black">My Applications</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {myApplications.map(app => {
                       const coordinator = teachers.find(t => t.id === app.teacherId);
                       return (
                          <div key={app.id} className="bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100 group hover:shadow-xl transition-all">
                             <div className="flex justify-between items-start mb-6">
                                <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl"><UploadCloud size={24} /></div>
                                <div className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest ${app.status === 'SHORTLISTED' ? 'bg-emerald-50 text-emerald-600' : app.status === 'REJECTED' ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-500'}`}>
                                   {app.status}
                                </div>
                             </div>
                             <h4 className="text-lg font-black text-slate-900 mb-1">Resume Submission</h4>
                             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">To: {coordinator?.name}</p>
                             <div className="bg-slate-50 p-4 rounded-2xl flex items-center gap-3 mb-6">
                                <FileText size={16} className="text-slate-400" />
                                <span className="text-xs font-bold text-slate-600 truncate">{app.resumeFile.name}</span>
                             </div>
                             {app.aiAnalysis ? (
                                <div className="bg-slate-50 p-5 rounded-[2rem] text-xs text-slate-600 font-medium leading-relaxed whitespace-pre-line border border-slate-100">
                                   <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest block mb-2">AI Feedback</span>
                                   {app.aiAnalysis}
                                </div>
                             ) : (
                                <div className="p-5 border-2 border-dashed border-slate-100 rounded-[2rem] text-center">
                                   <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Analysis Pending</span>
                                </div>
                             )}
                          </div>
                       );
                    })}
                    {myApplications.length === 0 && (
                       <div className="col-span-full py-20 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[3rem] flex flex-col items-center justify-center text-slate-400 font-bold">
                          <AlertCircle size={32} className="mb-4" />
                          <p>No active applications found.</p>
                       </div>
                    )}
                 </div>
              </div>
           </div>
        )}

        {activeView === 'PORTFOLIO' && !selectedClassId && (
           <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 animate-fade-in-up">
              {/* Existing Portfolio Content */}
              <div className="lg:col-span-1 bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm h-fit">
                 <h3 className="text-xl font-black mb-8 flex items-center gap-3 text-indigo-600"><Award size={22} /> Add Certification</h3>
                 <div className="space-y-6">
                    <input value={certTitle} onChange={e => setCertTitle(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-5 font-bold outline-none focus:border-indigo-200" placeholder="Certificate Title" />
                    <input value={certIssuer} onChange={e => setCertIssuer(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-5 font-bold outline-none focus:border-indigo-200" placeholder="Issuing Organization" />
                    
                    <div className={`relative w-full h-32 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-3 transition-all ${certFile ? 'border-indigo-500 bg-indigo-50/30' : 'border-slate-200 hover:border-indigo-300 bg-slate-50'}`}>
                       <input 
                         ref={certInputRef}
                         type="file" 
                         accept=".pdf,.png,.jpg,.jpeg"
                         onChange={handleCertFileSelect}
                         className="absolute inset-0 opacity-0 cursor-pointer"
                       />
                       {certFile ? (
                         <div className="flex items-center gap-2">
                           <FileText size={20} className="text-indigo-600"/>
                           <p className="text-xs font-black text-slate-700 max-w-[150px] truncate">{certFile.name}</p>
                         </div>
                       ) : (
                         <>
                           <UploadCloud size={24} className="text-slate-300"/>
                           <p className="text-[10px] font-bold text-slate-400">Upload File (Max 500KB)</p>
                         </>
                       )}
                    </div>

                    <button onClick={handleUploadCertificate} disabled={!certTitle || !certIssuer || !certFile || isUploadingCert} className="w-full bg-indigo-600 text-white py-6 rounded-2xl font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl disabled:opacity-50 flex items-center justify-center gap-3">
                        {isUploadingCert ? <Loader2 className="animate-spin" size={18} /> : null}
                        {isUploadingCert ? 'Uploading...' : 'Upload to Portfolio'}
                    </button>
                 </div>
              </div>

              <div className="lg:col-span-2 space-y-8">
                 <h3 className="text-xl font-black">My Certifications</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {myCertificates.map(cert => (
                       <div key={cert.id} className="bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100 group hover:shadow-xl transition-all relative">
                          <div className="absolute top-8 right-8 text-slate-300 group-hover:text-indigo-600 transition-colors"><Award size={24} /></div>
                          <h4 className="text-lg font-black text-slate-900 mb-1 pr-10">{cert.title}</h4>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">{cert.issuer}</p>
                          <a 
                             href={`data:${cert.file.type};base64,${cert.file.data}`} 
                             download={cert.file.name}
                             className="w-full bg-slate-50 text-slate-600 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-50 hover:text-indigo-600 transition-all flex items-center justify-center gap-2"
                          >
                             <UploadCloud size={14} /> Download Certificate
                          </a>
                       </div>
                    ))}
                    {myCertificates.length === 0 && (
                       <div className="col-span-full py-20 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[3rem] flex flex-col items-center justify-center text-slate-400 font-bold">
                          <Award size={32} className="mb-4" />
                          <p>Your portfolio is empty.</p>
                       </div>
                    )}
                 </div>
              </div>
           </div>
        )}
      </main>
    </div>
  );
};

export default StudentDashboard;
