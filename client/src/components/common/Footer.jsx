import React from 'react';
import { Linkedin, Github, Mail } from 'lucide-react';

export const Footer = ({ compact = false, maxWidth = 'max-w-6xl' }) => {
  const year = new Date().getFullYear();

  return (
    <footer
      className={`border-t border-[#E5E2DA] bg-[#F7F6F2] text-zinc-600 print:hidden ${
        compact ? 'mt-8 pt-5 pb-2 bg-transparent' : ''
      }`}
    >
      <div
        className={`${
          compact ? 'w-full' : `${maxWidth} w-full mx-auto px-4 sm:px-6 lg:px-8 py-5`
        } flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs`}
      >
        <p className="text-zinc-600">
          © {year} <span className="font-semibold text-zinc-900">Akash Kumar Maurya</span>. All rights reserved.
        </p>

        <nav aria-label="Creator contact links" className="flex flex-wrap items-center gap-4">
          <a
            href="https://www.linkedin.com/in/akash-maurya-ba13362a7"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-zinc-600 hover:text-zinc-900 transition-colors"
          >
            <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>LinkedIn</span>
          </a>

          <a
            href="https://github.com/MrAKM123"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-zinc-600 hover:text-zinc-900 transition-colors"
          >
            <Github className="w-3.5 h-3.5" aria-hidden="true" />
            <span>GitHub</span>
          </a>

          <a
            href="mailto:akashmaurya2905@gmail.com"
            className="inline-flex items-center gap-1.5 text-zinc-600 hover:text-zinc-900 transition-colors"
          >
            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
            <span>akashmaurya2905@gmail.com</span>
          </a>
        </nav>
      </div>
    </footer>
  );
};

export default Footer;
