import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

interface AdminLogoProps {
  to?: string;
  inverted?: boolean;
}

export function AdminLogo({ to = '/overview', inverted = false }: AdminLogoProps) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5">
      <div className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
        <ShieldCheck className="h-5 w-5" />
      </div>
      <div className="leading-tight">
        <span
          className={`block text-base font-bold tracking-tight ${
            inverted ? 'text-white' : 'text-slate-900'
          }`}
        >
          Expense<span className={inverted ? 'text-blue-400' : 'text-blue-600'}>Manager</span>
        </span>
        <span
          className={`block text-[10px] font-semibold uppercase tracking-widest ${
            inverted ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          Admin Console
        </span>
      </div>
    </Link>
  );
}
