import { ExternalLink } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="border-t border-border bg-muted/30 py-4 mt-auto">
      <div className="container flex flex-col sm:flex-row items-center justify-center gap-2 text-sm text-muted-foreground">
        <span>Developed by</span>
        <a
          href="https://shivam-garud.vercel.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
        >
          Shivam Garud
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </footer>
  );
};

export default Footer;
