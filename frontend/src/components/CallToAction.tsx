
import type React from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';

const CallToAction: React.FC = () => {
  return (
    <section className="py-20 px-4">
      <div className="container mx-auto max-w-4xl bg-compilex-dark-lighter rounded-lg p-8 md:p-12 border border-compilex-gray-dark relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-40 h-40 bg-compilex-red/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-compilex-red/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-3xl"></div>
        
        <div className="text-center relative z-10">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Elevate Your Coding Journey?</h2>
          <p className="text-gray-400 max-w-2xl mx-auto mb-8">
            Improve your skills, prepare for interviews and get in touch with employers.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild className="px-8 py-6 text-lg">
              <Link to="/sign-up">Create Free Account</Link>
            </Button>
            <Button asChild variant="outline" className="px-8 py-6 text-lg">
              <Link to="/demo">Try the demo</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CallToAction;
