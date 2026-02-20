import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

type AdminStatus = 'none' | 'pending' | 'approved' | 'rejected';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isAdmin: boolean;
  adminStatus: AdminStatus;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  requestAdminAccess: (email: string, password: string) => Promise<{ error: Error | null; status?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminStatus, setAdminStatus] = useState<AdminStatus>('none');
  const [isLoading, setIsLoading] = useState(true);

  const checkAdminRole = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role, status')
        .eq('user_id', userId)
        .eq('role', 'admin')
        .maybeSingle() as { data: { role: string; status: string } | null; error: any };
      
      if (error) {
        console.error('Error checking admin role:', error);
        return { isAdmin: false, status: 'none' as AdminStatus };
      }
      if (!data) return { isAdmin: false, status: 'none' as AdminStatus };
      
      return {
        isAdmin: data.status === 'approved',
        status: data.status as AdminStatus,
      };
    } catch (err) {
      console.error('Error in checkAdminRole:', err);
      return { isAdmin: false, status: 'none' as AdminStatus };
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          setTimeout(() => {
            checkAdminRole(session.user.id).then(({ isAdmin: admin, status }) => {
              setIsAdmin(admin);
              setAdminStatus(status);
            });
          }, 0);
        } else {
          setIsAdmin(false);
          setAdminStatus('none');
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        checkAdminRole(session.user.id).then(({ isAdmin: admin, status }) => {
          setIsAdmin(admin);
          setAdminStatus(status);
          setIsLoading(false);
        });
      } else {
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string) => {
    const redirectUrl = `${window.location.origin}/`;
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirectUrl },
    });
    return { error };
  };

  const requestAdminAccess = async (email: string, password: string) => {
    try {
      // First sign up the user
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/` },
      });

      if (signUpError) {
        // If already registered, try signing in
        if (signUpError.message.includes('already registered')) {
          const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
          if (signInError) return { error: signInError };
          
          // Check if already has a role
          const { data: existingRole } = await supabase
            .from('user_roles')
            .select('status')
            .eq('user_id', signInData.user.id)
            .eq('role', 'admin')
            .maybeSingle() as { data: { status: string } | null };

          if (existingRole) {
            return { error: null, status: existingRole.status };
          }

          // Insert pending role
          await supabase.from('user_roles').insert({
            user_id: signInData.user.id,
            role: 'admin',
            status: 'pending',
          } as any);

          // Send approval email
          await supabase.functions.invoke('admin-approval', {
            body: { email },
          });

          await supabase.auth.signOut();
          return { error: null, status: 'pending' };
        }
        return { error: signUpError };
      }

      if (signUpData.user) {
        // Insert pending role for new user
        await supabase.from('user_roles').insert({
          user_id: signUpData.user.id,
          role: 'admin',
          status: 'pending',
        } as any);

        // Send approval email
        await supabase.functions.invoke('admin-approval', {
          body: { email },
        });

        await supabase.auth.signOut();
      }

      return { error: null, status: 'pending' };
    } catch (err: any) {
      return { error: err };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setIsAdmin(false);
    setAdminStatus('none');
  };

  return (
    <AuthContext.Provider value={{ user, session, isAdmin, adminStatus, isLoading, signIn, signUp, signOut, requestAdminAccess }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
