import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import ParticleBackground from '@/components/ParticleBackground';
import { Mail, Lock, ShieldCheck, AlertCircle, CheckCircle2, Cloud, Server, Database, UserPlus, Clock } from 'lucide-react';

const emailSchema = z.string().email('Invalid email address');
const passwordSchema = z.string().min(6, 'Password must be at least 6 characters');

type TabType = 'signin' | 'request';

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo') || '/admin';

  const { user, isLoading, isAdmin, adminStatus, signIn, requestAdminAccess } = useAuth();

  const [activeTab, setActiveTab] = useState<TabType>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [shake, setShake] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [pendingMessage, setPendingMessage] = useState('');

  useEffect(() => {
    if (user && !isLoading) {
      if (adminStatus === 'approved') {
        setShowSuccess(true);
        setTimeout(() => navigate(returnTo), 1200);
      } else if (adminStatus === 'pending') {
        setPendingMessage('Your admin account is waiting for approval.');
      } else if (adminStatus === 'rejected') {
        setPendingMessage('Your admin access request was rejected.');
      }
    }
  }, [user, isLoading, isAdmin, adminStatus, navigate, returnTo]);

  const validateForm = () => {
    const newErrors: { email?: string; password?: string } = {};
    try { emailSchema.parse(email); } catch (e) {
      if (e instanceof z.ZodError) newErrors.email = e.errors[0].message;
    }
    try { passwordSchema.parse(password); } catch (e) {
      if (e instanceof z.ZodError) newErrors.password = e.errors[0].message;
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 600);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) { triggerShake(); return; }
    setIsSubmitting(true);
    setPendingMessage('');
    const { error } = await signIn(email, password);
    setIsSubmitting(false);
    if (error) {
      triggerShake();
      toast({ title: 'Access Denied', description: 'Invalid email or password.', variant: 'destructive' });
    }
    // Status check happens in useEffect after auth state changes
  };

  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) { triggerShake(); return; }
    setIsSubmitting(true);
    setPendingMessage('');
    const { error, status } = await requestAdminAccess(email, password);
    setIsSubmitting(false);

    if (error) {
      triggerShake();
      toast({ title: 'Request Failed', description: error.message, variant: 'destructive' });
      return;
    }

    if (status === 'approved') {
      toast({ title: 'Already Approved', description: 'You already have admin access. Please sign in.' });
      setActiveTab('signin');
    } else if (status === 'pending') {
      setPendingMessage('Your request has been submitted. Please wait for Super Admin approval.');
      toast({ title: 'Request Submitted', description: 'An approval email has been sent to the Super Admin.' });
    } else if (status === 'rejected') {
      setPendingMessage('Your admin access was previously rejected.');
      toast({ title: 'Request Rejected', description: 'Your admin access was rejected.', variant: 'destructive' });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[hsl(222,47%,6%)]">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="w-10 h-10 border-2 border-t-transparent border-[hsl(221,83%,60%)] rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center"
      style={{ background: 'linear-gradient(135deg, hsl(222,47%,5%) 0%, hsl(225,50%,10%) 40%, hsl(230,45%,8%) 100%)' }}>

      <ParticleBackground />

      {/* Ambient glow orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full opacity-10 blur-[120px] pointer-events-none"
        style={{ background: 'hsl(221,83%,53%)' }} />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full opacity-[0.08] blur-[100px] pointer-events-none"
        style={{ background: 'hsl(260,70%,50%)' }} />

      {/* Floating tech icons */}
      <motion.div animate={{ y: [0, -15, 0] }} transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
        className="absolute top-20 right-20 opacity-10 text-[hsl(221,83%,60%)] hidden md:block">
        <Cloud size={48} />
      </motion.div>
      <motion.div animate={{ y: [0, 12, 0] }} transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut', delay: 1 }}
        className="absolute bottom-32 left-16 opacity-10 text-[hsl(221,83%,60%)] hidden md:block">
        <Server size={40} />
      </motion.div>
      <motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut', delay: 0.5 }}
        className="absolute top-40 left-32 opacity-10 text-[hsl(260,70%,50%)] hidden md:block">
        <Database size={36} />
      </motion.div>

      {/* Success overlay */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[hsl(222,47%,6%)/90] backdrop-blur-sm">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }}>
              <CheckCircle2 size={80} className="text-[hsl(142,76%,45%)]" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Login Card */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={shake ? { x: [-10, 10, -10, 10, 0], opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
        transition={shake ? { duration: 0.4 } : { duration: 0.6, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md mx-4"
      >
        <div className="rounded-2xl border p-8"
          style={{
            background: 'hsla(222,47%,10%,0.6)',
            backdropFilter: 'blur(24px)',
            borderColor: shake ? 'hsl(0,84%,50%)' : 'hsla(221,83%,53%,0.15)',
            boxShadow: shake
              ? '0 0 40px hsla(0,84%,50%,0.2), 0 20px 60px hsla(0,0%,0%,0.4)'
              : '0 0 40px hsla(221,83%,53%,0.08), 0 20px 60px hsla(0,0%,0%,0.4)',
            transition: 'border-color 0.3s, box-shadow 0.3s',
          }}>

          {/* Header */}
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="mx-auto w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
              style={{ background: 'linear-gradient(135deg, hsl(221,83%,53%), hsl(260,70%,50%))' }}>
              <ShieldCheck className="h-8 w-8 text-white" />
            </motion.div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Admin Portal</h1>
            <p className="text-sm mt-1" style={{ color: 'hsl(215,20%,55%)' }}>
              Fortune Cloud Technologies
            </p>
          </div>

          {/* Tabs */}
          <div className="flex mb-6 rounded-xl p-1" style={{ background: 'hsla(221,83%,53%,0.08)' }}>
            <button
              onClick={() => { setActiveTab('signin'); setPendingMessage(''); }}
              className="flex-1 py-2.5 text-sm font-medium rounded-lg transition-all duration-300 flex items-center justify-center gap-2"
              style={{
                background: activeTab === 'signin' ? 'linear-gradient(135deg, hsl(221,83%,53%), hsl(260,70%,50%))' : 'transparent',
                color: activeTab === 'signin' ? 'white' : 'hsl(215,20%,55%)',
              }}>
              <Lock size={14} /> Sign In
            </button>
            <button
              onClick={() => { setActiveTab('request'); setPendingMessage(''); }}
              className="flex-1 py-2.5 text-sm font-medium rounded-lg transition-all duration-300 flex items-center justify-center gap-2"
              style={{
                background: activeTab === 'request' ? 'linear-gradient(135deg, hsl(221,83%,53%), hsl(260,70%,50%))' : 'transparent',
                color: activeTab === 'request' ? 'white' : 'hsl(215,20%,55%)',
              }}>
              <UserPlus size={14} /> Request Access
            </button>
          </div>

          {/* Pending/Rejected Message */}
          <AnimatePresence>
            {pendingMessage && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-5 rounded-xl p-4 flex items-center gap-3"
                style={{
                  background: pendingMessage.includes('rejected')
                    ? 'hsla(0,84%,50%,0.1)'
                    : 'hsla(45,96%,53%,0.1)',
                  border: `1px solid ${pendingMessage.includes('rejected') ? 'hsla(0,84%,50%,0.3)' : 'hsla(45,96%,53%,0.3)'}`,
                }}>
                <Clock size={18} style={{ color: pendingMessage.includes('rejected') ? 'hsl(0,84%,60%)' : 'hsl(45,96%,53%)' }} />
                <p className="text-sm" style={{ color: pendingMessage.includes('rejected') ? 'hsl(0,84%,70%)' : 'hsl(45,96%,70%)' }}>
                  {pendingMessage}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
          <form onSubmit={activeTab === 'signin' ? handleSignIn : handleRequestAccess} className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium" style={{ color: 'hsl(215,20%,65%)' }}>Email</label>
              <div className="relative group">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 transition-colors"
                  style={{ color: 'hsl(215,20%,45%)' }} />
                <input
                  id="email"
                  type="email"
                  placeholder="admin@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-12 pl-11 pr-4 rounded-xl text-sm text-white placeholder:text-[hsl(215,20%,35%)] outline-none transition-all duration-300 focus:ring-2"
                  style={{
                    background: 'hsla(222,47%,8%,0.8)',
                    border: `1px solid ${errors.email ? 'hsl(0,84%,50%)' : 'hsla(221,83%,53%,0.12)'}`,
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'hsl(221,83%,53%)';
                    e.target.style.boxShadow = '0 0 20px hsla(221,83%,53%,0.15)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = errors.email ? 'hsl(0,84%,50%)' : 'hsla(221,83%,53%,0.12)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
              <AnimatePresence>
                {errors.email && (
                  <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="text-xs flex items-center gap-1" style={{ color: 'hsl(0,84%,60%)' }}>
                    <AlertCircle size={12} /> {errors.email}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium" style={{ color: 'hsl(215,20%,65%)' }}>Password</label>
              <div className="relative group">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 transition-colors"
                  style={{ color: 'hsl(215,20%,45%)' }} />
                <input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-12 pl-11 pr-4 rounded-xl text-sm text-white placeholder:text-[hsl(215,20%,35%)] outline-none transition-all duration-300"
                  style={{
                    background: 'hsla(222,47%,8%,0.8)',
                    border: `1px solid ${errors.password ? 'hsl(0,84%,50%)' : 'hsla(221,83%,53%,0.12)'}`,
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'hsl(221,83%,53%)';
                    e.target.style.boxShadow = '0 0 20px hsla(221,83%,53%,0.15)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = errors.password ? 'hsl(0,84%,50%)' : 'hsla(221,83%,53%,0.12)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
              <AnimatePresence>
                {errors.password && (
                  <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="text-xs flex items-center gap-1" style={{ color: 'hsl(0,84%,60%)' }}>
                    <AlertCircle size={12} /> {errors.password}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full h-12 rounded-xl text-sm font-semibold text-white transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden"
              style={{
                background: activeTab === 'request'
                  ? 'linear-gradient(135deg, hsl(142,76%,36%), hsl(160,84%,39%))'
                  : 'linear-gradient(135deg, hsl(221,83%,53%), hsl(260,70%,50%))',
                boxShadow: activeTab === 'request'
                  ? '0 4px 20px hsla(142,76%,36%,0.3)'
                  : '0 4px 20px hsla(221,83%,53%,0.3)',
              }}>
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                    className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full" />
                  {activeTab === 'signin' ? 'Authenticating...' : 'Submitting...'}
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  {activeTab === 'signin' ? <><Lock size={16} /> Sign In</> : <><UserPlus size={16} /> Request Admin Access</>}
                </span>
              )}
            </motion.button>
          </form>

          {/* Footer */}
          <p className="text-center text-xs mt-6" style={{ color: 'hsl(215,20%,40%)' }}>
            Secured by Fortune Cloud Technologies
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Auth;
