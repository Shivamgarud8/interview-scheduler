import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import ParticleBackground from '@/components/ParticleBackground';
import { Mail, Lock, ShieldCheck, AlertCircle, CheckCircle2, Cloud, Server, Database } from 'lucide-react';

const emailSchema = z.string().email('Invalid email address');
const passwordSchema = z.string().min(6, 'Password must be at least 6 characters');

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo') || '/admin';

  const { user, isLoading, signIn, signUp } = useAuth();

  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [shake, setShake] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (user && !isLoading) {
      setShowSuccess(true);
      setTimeout(() => navigate(returnTo), 1200);
    }
  }, [user, isLoading, navigate, returnTo]);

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
    const { error } = await signIn(email, password);
    setIsSubmitting(false);
    if (error) {
      triggerShake();
      toast({ title: 'Access Denied', description: 'Invalid credentials. Please try again.', variant: 'destructive' });
    } else {
      toast({ title: 'Welcome back! 👋', description: 'Authentication successful.' });
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) { triggerShake(); return; }
    setIsSubmitting(true);
    const { error } = await signUp(email, password);
    setIsSubmitting(false);
    if (error) {
      triggerShake();
      toast({
        title: error.message.includes('already registered') ? 'Account Exists' : 'Sign Up Failed',
        description: error.message.includes('already registered')
          ? 'This email is already registered. Please sign in instead.'
          : error.message,
        variant: 'destructive',
      });
    } else {
      toast({ title: 'Check your email! 📧', description: 'We sent you a confirmation link.' });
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
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full opacity-8 blur-[100px] pointer-events-none"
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
            {(['signin', 'signup'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className="flex-1 py-2.5 text-sm font-medium rounded-lg transition-all duration-300"
                style={{
                  background: activeTab === tab ? 'linear-gradient(135deg, hsl(221,83%,53%), hsl(260,70%,50%))' : 'transparent',
                  color: activeTab === tab ? 'white' : 'hsl(215,20%,55%)',
                }}>
                {tab === 'signin' ? 'Sign In' : 'Sign Up'}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={activeTab === 'signin' ? handleSignIn : handleSignUp} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium" style={{ color: 'hsl(215,20%,65%)' }}>Email</Label>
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
                    boxShadow: 'none',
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
              <Label htmlFor="password" className="text-sm font-medium" style={{ color: 'hsl(215,20%,65%)' }}>Password</Label>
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
                background: 'linear-gradient(135deg, hsl(221,83%,53%), hsl(260,70%,50%))',
                boxShadow: '0 4px 20px hsla(221,83%,53%,0.3)',
              }}>
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                    className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full" />
                  Authenticating...
                </span>
              ) : (
                activeTab === 'signin' ? 'Sign In' : 'Create Account'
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
