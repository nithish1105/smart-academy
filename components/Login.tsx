
import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Role } from '../types';
import { SQL_SCHEMA } from '../utils/schema';
import { Lock, Mail, Check, GraduationCap, School, Eye, EyeOff, ChevronRight, Sparkles, Database as DbIcon, AlertCircle, AlertTriangle, Copy, Loader2, Star } from 'lucide-react';

const Login: React.FC = () => {
    const { login, register, students, teachers, isDbConnected, seedDatabase } = useApp();
    const [activeTab, setActiveTab] = useState<Role>(Role.STUDENT);
    const [error, setError] = useState('');
    const [copiedSql, setCopiedSql] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [isSeeding, setIsSeeding] = useState(false);

    // Registration State
    const [isRegistering, setIsRegistering] = useState(false);
    const [regName, setRegName] = useState('');
    const [regRollNo, setRegRollNo] = useState('');
    const [regEmail, setRegEmail] = useState('');
    const [regPassword, setRegPassword] = useState('');
    const [regBranch, setRegBranch] = useState('CSE');
    const [regYear, setRegYear] = useState('1');
    const [regSem, setRegSem] = useState('1');
    const [regSection, setRegSection] = useState('A');

    const isStudent = activeTab === Role.STUDENT;
    const themeBg = isStudent ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200';
    const themeText = isStudent ? 'text-indigo-600' : 'text-emerald-600';
    const themeGradient = isStudent ? 'from-indigo-600 via-indigo-700 to-violet-800' : 'from-emerald-600 via-emerald-700 to-teal-800';
    const accentBlob = isStudent ? 'bg-indigo-500' : 'bg-emerald-500';

    // Calculate sum of logins across all users
    const totalLogins = [...students, ...teachers].reduce((sum, u) => sum + (u.loginCount || 0), 0);

    useEffect(() => {
        if (!isDbConnected) setError("System Status: Low Connectivity. Offline modules active.");
    }, [isDbConnected]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const result = await login(identifier.trim(), activeTab, password.trim());
        if (!result.success) {
            setError(result.message || 'Verification failed. Please re-check credentials.');
        }
    };

    const handleDemoLogin = async (id: string, pass: string, role: Role) => {
        setError('');
        setActiveTab(role);
        setIdentifier(id);
        setPassword(pass);
        const result = await login(id, role, pass);
        if (!result.success) {
            setError(result.message || 'Demo verification failed.');
        }
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        
        let result;
        if (activeTab === Role.STUDENT) {
            if (!regRollNo.trim() || !regName.trim() || !regEmail.trim() || !regPassword.trim()) {
                setError("Please fill all required fields.");
                return;
            }
            result = await register(Role.STUDENT, {
                name: regName.trim(),
                rollNo: regRollNo.trim().toUpperCase(),
                email: regEmail.trim(),
                password: regPassword.trim(),
                branch: regBranch,
                year: regYear,
                sem: regSem,
                section: regSection
            });
        } else {
            if (!regName.trim() || !regEmail.trim() || !regPassword.trim()) {
                setError("Please fill all required fields.");
                return;
            }
            result = await register(Role.TEACHER, {
                name: regName.trim(),
                email: regEmail.trim(),
                password: regPassword.trim()
            });
        }

        if (result.success) {
            alert("Registration successful! You can now log in.");
            setIsRegistering(false);
            setIdentifier(activeTab === Role.STUDENT ? regRollNo.toUpperCase() : regEmail);
            setPassword(regPassword);
            // Reset fields
            setRegName(''); setRegRollNo(''); setRegEmail(''); setRegPassword('');
        } else {
            setError(result.message || "Registration failed.");
        }
    };

    const copySqlToClipboard = () => {
        navigator.clipboard.writeText(SQL_SCHEMA).then(() => {
            setCopiedSql(true);
            setTimeout(() => setCopiedSql(false), 2000);
        });
    };

    const handleQuickSeed = async () => {
        setIsSeeding(true);
        try {
            const s = await seedDatabase();
            if (s) {
                alert("Campus Records Initialized Successfully!");
            } else {
                alert("Data injection interrupted. Check database logs.");
            }
        } finally { setIsSeeding(false); }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 md:p-12 bg-white relative overflow-hidden transition-all duration-1000">
            {/* Dynamic Background Blobs */}
            <div className={`absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full blur-[160px] opacity-[0.15] animate-float transition-colors duration-1000 ${accentBlob}`}></div>
            <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full blur-[200px] opacity-[0.08] animate-pulse-soft transition-colors duration-1000 ${isStudent ? 'bg-purple-400' : 'bg-teal-400'}`}></div>
            <div className={`absolute -bottom-40 -right-40 w-[600px] h-[600px] rounded-full blur-[160px] opacity-[0.15] animate-float transition-colors duration-1000 delay-2000 ${accentBlob}`}></div>

            <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 relative z-10 bg-white/40 backdrop-blur-3xl rounded-[4rem] border border-white/60 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.12)] overflow-hidden transition-all duration-700">

                {/* Visual Brand Panel */}
                <div className={`hidden lg:flex flex-col justify-between p-24 relative overflow-hidden transition-all duration-1000 bg-gradient-to-br ${themeGradient}`}>
                    <div className="absolute inset-0 opacity-[0.07] bg-[url('https://www.transparenttextures.com/patterns/graphy.png')]"></div>
                    <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-t from-black/20 to-transparent"></div>

                    <div className="relative z-10">
                        <div className="flex items-center gap-5 mb-24">
                            <div className="bg-white p-5 rounded-[2rem] shadow-[0_20px_40px_-10px_rgba(0,0,0,0.2)]">
                                <img src="/logo.jpg" className="w-14 h-14 object-contain rounded-xl" />
                            </div>
                            <div className="text-white">
                                <span className="text-[10px] font-black tracking-[0.6em] opacity-70 block mb-1">ACEM CAMPUS</span>
                                <h2 className="text-4xl font-black tracking-tighter uppercase leading-none">Portal</h2>
                            </div>
                        </div>

                        <div className="space-y-10">
                            <h1 className="text-8xl font-black text-white leading-[0.9] tracking-tighter">
                                Digital <br /> <span className="text-white/40">Future.</span>
                            </h1>
                            <p className="text-white/80 text-xl font-medium leading-relaxed max-w-sm">
                                Seamlessly managing academic growth at Aditya College of Engineering, Madanapalle.
                            </p>
                        </div>
                    </div>

                    <div className="relative z-10">
                        <div className="bg-white/10 backdrop-blur-xl border border-white/20 p-8 rounded-[3rem] flex items-center gap-6 group hover:bg-white/20 transition-all cursor-default">
                            <div className="w-16 h-16 rounded-[1.8rem] bg-white flex items-center justify-center text-indigo-600 shadow-2xl">
                                <Star className="fill-indigo-600" size={32} />
                            </div>
                            <div>
                                <p className="text-white font-black text-xl">Top Ranked</p>
                                <p className="text-white/60 text-[10px] font-black uppercase tracking-widest">Engineering Excellence</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Auth Panel */}
                <div className="p-12 md:p-20 flex flex-col justify-center bg-white/80 max-h-[90vh] overflow-y-auto custom-scrollbar">
                    <header className="mb-8 text-center lg:text-left">
                        <div className={`inline-flex items-center gap-2 px-4 py-1.5 bg-slate-100 border border-slate-200/50 rounded-full text-[9px] font-black uppercase tracking-widest ${themeText} mb-4`}>
                            <DbIcon size={12} /> Portal Logins: <span className="text-slate-800">{totalLogins}</span>
                        </div>
                        <h2 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">
                            {isRegistering ? 'Create Account' : 'Welcome Back'}
                        </h2>
                        <p className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[9px]">
                            {isRegistering ? 'Register your ACEM Credentials' : 'Secure Identity Verification'}
                        </p>
                    </header>

                    {/* Role Switcher */}
                    <div className="bg-slate-100/50 p-2 rounded-[2.5rem] flex mb-8 border border-slate-200/50">
                        <button
                            type="button"
                            onClick={() => { setActiveTab(Role.STUDENT); setError(''); }}
                            className={`flex-1 py-4 px-6 rounded-[2rem] text-[9px] font-black uppercase tracking-[0.3em] transition-all duration-700 flex items-center justify-center gap-2.5 ${isStudent ? 'bg-white text-indigo-600 shadow-xl shadow-indigo-500/10 scale-105' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                            <GraduationCap size={18} /> Student
                        </button>
                        <button
                            type="button"
                            onClick={() => { setActiveTab(Role.TEACHER); setError(''); }}
                            className={`flex-1 py-4 px-6 rounded-[2rem] text-[9px] font-black uppercase tracking-[0.3em] transition-all duration-700 flex items-center justify-center gap-2.5 ${!isStudent ? 'bg-white text-emerald-600 shadow-xl shadow-emerald-500/10 scale-105' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                            <School size={18} /> Faculty
                        </button>
                    </div>

                    {error && <div className="mb-6 bg-red-50 text-red-600 text-[9px] font-black uppercase tracking-widest p-5 rounded-[2rem] flex items-center border-2 border-red-100 animate-fade-in-up"><AlertCircle size={20} className="mr-3" /> {error}</div>}

                    {isRegistering ? (
                        /* Registration Form */
                        <form onSubmit={handleRegister} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.5em] ml-6">Full Name</label>
                                <input
                                    type="text"
                                    value={regName}
                                    onChange={(e) => setRegName(e.target.value)}
                                    className="pl-8 block w-full rounded-[2rem] border-2 border-slate-100 bg-slate-50 px-8 py-5 text-slate-900 font-black focus:bg-white focus:ring-[10px] focus:ring-slate-100 focus:border-slate-300 outline-none transition-all placeholder:text-slate-300 shadow-inner text-sm"
                                    placeholder="Enter your full name"
                                    required
                                />
                            </div>

                            {isStudent && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] ml-6">Roll Number</label>
                                        <input
                                            type="text"
                                            value={regRollNo}
                                            onChange={(e) => setRegRollNo(e.target.value)}
                                            className="pl-8 block w-full rounded-[2rem] border-2 border-slate-100 bg-slate-50 px-8 py-5 text-slate-900 font-black focus:bg-white focus:ring-[10px] focus:ring-slate-100 focus:border-slate-300 outline-none transition-all placeholder:text-slate-300 shadow-inner text-sm"
                                            placeholder="e.g. 22691A0501"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.4em] ml-6">Branch</label>
                                        <select
                                            value={regBranch}
                                            onChange={(e) => setRegBranch(e.target.value)}
                                            className="pl-8 block w-full rounded-[2rem] border-2 border-slate-100 bg-slate-50 px-8 py-5 text-slate-900 font-black focus:bg-white focus:ring-[10px] focus:ring-slate-100 focus:border-slate-300 outline-none transition-all shadow-inner text-sm appearance-none"
                                        >
                                            <option value="CSE">CSE</option>
                                            <option value="ECE">ECE</option>
                                            <option value="EEE">EEE</option>
                                            <option value="MECH">MECH</option>
                                            <option value="CIVIL">CIVIL</option>
                                        </select>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.5em] ml-6">Email Address</label>
                                <input
                                    type="email"
                                    value={regEmail}
                                    onChange={(e) => setRegEmail(e.target.value)}
                                    className="pl-8 block w-full rounded-[2rem] border-2 border-slate-100 bg-slate-50 px-8 py-5 text-slate-900 font-black focus:bg-white focus:ring-[10px] focus:ring-slate-100 focus:border-slate-300 outline-none transition-all placeholder:text-slate-300 shadow-inner text-sm"
                                    placeholder={isStudent ? 'e.g. student@acem.ac.in' : 'e.g. faculty@acem.ac.in'}
                                    required
                                />
                            </div>

                            {isStudent && (
                                <div className="grid grid-cols-3 gap-2">
                                    <div className="space-y-1">
                                        <label className="text-[8px] font-black text-slate-400 uppercase tracking-wider ml-4">Year</label>
                                        <select
                                            value={regYear}
                                            onChange={(e) => setRegYear(e.target.value)}
                                            className="pl-4 pr-4 block w-full rounded-[1.5rem] border-2 border-slate-100 bg-slate-50 py-4 text-slate-900 font-black focus:bg-white outline-none transition-all text-xs"
                                        >
                                            <option value="1">1st</option>
                                            <option value="2">2nd</option>
                                            <option value="3">3rd</option>
                                            <option value="4">4th</option>
                                        </select>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[8px] font-black text-slate-400 uppercase tracking-wider ml-4">Sem</label>
                                        <select
                                            value={regSem}
                                            onChange={(e) => setRegSem(e.target.value)}
                                            className="pl-4 pr-4 block w-full rounded-[1.5rem] border-2 border-slate-100 bg-slate-50 py-4 text-slate-900 font-black focus:bg-white outline-none transition-all text-xs"
                                        >
                                            {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s.toString()}>{s}</option>)}
                                        </select>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[8px] font-black text-slate-400 uppercase tracking-wider ml-4">Section</label>
                                        <select
                                            value={regSection}
                                            onChange={(e) => setRegSection(e.target.value)}
                                            className="pl-4 pr-4 block w-full rounded-[1.5rem] border-2 border-slate-100 bg-slate-50 py-4 text-slate-900 font-black focus:bg-white outline-none transition-all text-xs"
                                        >
                                            <option value="A">Sec A</option>
                                            <option value="B">Sec B</option>
                                            <option value="C">Sec C</option>
                                        </select>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.5em] ml-6">Password</label>
                                <input
                                    type="password"
                                    value={regPassword}
                                    onChange={(e) => setRegPassword(e.target.value)}
                                    className="pl-8 block w-full rounded-[2rem] border-2 border-slate-100 bg-slate-50 px-8 py-5 text-slate-900 font-black focus:bg-white focus:ring-[10px] focus:ring-slate-100 focus:border-slate-300 outline-none transition-all placeholder:text-slate-300 shadow-inner text-sm"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>

                            <button type="submit" className={`w-full flex justify-center items-center py-6 rounded-[2rem] text-[10px] font-black uppercase tracking-[0.4em] text-white transition-all transform hover:-translate-y-1 active:scale-95 focus:outline-none ${themeBg} shadow-2xl shadow-opacity-30 group`}>
                                Register Account <ChevronRight size={18} className="ml-2 transition-transform group-hover:translate-x-1" />
                            </button>
                        </form>
                    ) : (
                        /* Login Form */
                        <form onSubmit={handleLogin} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.5em] ml-6">Academic ID</label>
                                <div className="relative group">
                                    <div className={`absolute inset-y-0 left-0 pl-8 flex items-center pointer-events-none transition-all duration-500 ${themeText} opacity-30 group-focus-within:opacity-100 group-focus-within:scale-110`}><Mail size={20} /></div>
                                    <input
                                        type="text"
                                        value={identifier}
                                        onChange={(e) => setIdentifier(e.target.value)}
                                        className="pl-20 block w-full rounded-[2rem] border-2 border-slate-100 bg-slate-50 px-8 py-5 text-slate-900 font-black focus:bg-white focus:ring-[10px] focus:ring-slate-100 focus:border-slate-300 outline-none transition-all placeholder:text-slate-300 shadow-inner text-sm"
                                        placeholder={isStudent ? 'e.g. 22691A0501' : 'Email Address / admin'}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.5em] ml-6">Security Key</label>
                                <div className="relative group">
                                    <div className={`absolute inset-y-0 left-0 pl-8 flex items-center pointer-events-none transition-all duration-500 ${themeText} opacity-30 group-focus-within:opacity-100 group-focus-within:scale-110`}><Lock size={20} /></div>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="pl-20 pr-20 block w-full rounded-[2rem] border-2 border-slate-100 bg-slate-50 px-8 py-5 text-slate-900 font-black focus:bg-white focus:ring-[10px] focus:ring-slate-100 focus:border-slate-300 outline-none transition-all placeholder:text-slate-300 shadow-inner text-sm"
                                        placeholder="••••••••"
                                        required
                                    />
                                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-8 flex items-center text-slate-300 hover:text-slate-600 transition-colors">
                                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                            </div>

                            <button type="submit" className={`w-full flex justify-center items-center py-6 rounded-[2rem] text-[10px] font-black uppercase tracking-[0.4em] text-white transition-all transform hover:-translate-y-1 active:scale-95 focus:outline-none ${themeBg} shadow-2xl shadow-opacity-30 group`}>
                                Verify & Enter Portal <ChevronRight size={18} className="ml-2 transition-transform group-hover:translate-x-1" />
                            </button>
                        </form>
                    )}

                    {/* Toggle Login/Register */}
                    <div className="text-center mt-6">
                        <button
                            type="button"
                            onClick={() => { setIsRegistering(!isRegistering); setError(''); }}
                            className={`text-[9px] font-black uppercase tracking-[0.3em] ${themeText} hover:opacity-80 transition-opacity`}
                        >
                            {isRegistering ? "Already have an account? Log In" : "Don't have an account? Register here"}
                        </button>
                    </div>

                    {/* Demo shortcuts (only in login mode) */}
                    {!isRegistering && (
                        <div className="mt-6 p-5 bg-slate-50/50 border border-slate-100 rounded-[2rem] space-y-3">
                            <h4 className="text-[8px] font-black text-slate-400 uppercase tracking-[0.3em] text-center">Quick Demo Shortcuts</h4>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => handleDemoLogin('22691A0501', 'pass', Role.STUDENT)}
                                    className="flex items-center justify-center gap-2 py-3 px-3 bg-white border border-slate-200 hover:border-indigo-300 text-[9px] font-black text-indigo-600 rounded-xl uppercase tracking-wider transition-all shadow-sm"
                                >
                                    <GraduationCap size={14} /> Student
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDemoLogin('admin', 'admin', Role.TEACHER)}
                                    className="flex items-center justify-center gap-2 py-3 px-3 bg-white border border-slate-200 hover:border-emerald-300 text-[9px] font-black text-emerald-600 rounded-xl uppercase tracking-wider transition-all shadow-sm"
                                >
                                    <School size={14} /> Faculty
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col gap-4 items-center">
                        <button onClick={handleQuickSeed} disabled={isSeeding} className="text-[9px] font-black text-slate-400 hover:text-indigo-600 transition-all uppercase tracking-[0.4em] flex items-center gap-3 group">
                            {isSeeding ? <Loader2 className="animate-spin" size={16} /> : <DbIcon size={16} className="group-hover:scale-110 transition-transform" />} Initialize Campus Data
                        </button>
                        <div className="flex gap-3">
                            <Star size={10} className="text-slate-200" />
                            <Star size={10} className="text-slate-200" />
                            <Star size={10} className="text-slate-200" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
