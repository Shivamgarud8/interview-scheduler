import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import Footer from '@/components/Footer';
import { Briefcase, Users, Shield, ArrowRight } from 'lucide-react';

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-primary/5">
      <main className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-6">
            <Briefcase className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            FCT Interview System
          </h1>
          <p className="text-lg text-muted-foreground max-w-md mx-auto">
            Streamlined interview slot booking, evaluation, and certification management
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
          {/* Student Portal Card */}
          <Card className="glass-card group hover:border-primary/30 transition-all duration-300 cursor-pointer"
                onClick={() => navigate('/book')}>
            <CardContent className="p-8 text-center">
              <div className="w-14 h-14 rounded-xl bg-success/10 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <Users className="h-7 w-7 text-success" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Student Portal</h2>
              <p className="text-muted-foreground text-sm mb-6">
                Book your interview slot or register as a walk-in candidate
              </p>
              <Button className="w-full gap-2 group-hover:bg-primary/90">
                Book Slot
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </CardContent>
          </Card>

          {/* Admin Portal Card */}
          <Card className="glass-card group hover:border-primary/30 transition-all duration-300 cursor-pointer"
                onClick={() => navigate('/admin')}>
            <CardContent className="p-8 text-center">
              <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <Shield className="h-7 w-7 text-primary" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Admin Portal</h2>
              <p className="text-muted-foreground text-sm mb-6">
                Manage interviews, monitor candidates, and evaluate results
              </p>
              <Button variant="outline" className="w-full gap-2">
                Admin Login
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Index;
