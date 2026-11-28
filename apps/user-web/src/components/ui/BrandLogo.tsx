import { Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  to?: string;
  inverted?: boolean;
}

export function BrandLogo({ to = '/', inverted = false }: BrandLogoProps) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group">
      <div
        className={`h-9 w-9 rounded-xl flex items-center justify-center transition-colors ${
          inverted
            ? 'bg-blue-600 text-white'
            : 'bg-slate-900 text-white group-hover:bg-blue-600'
        }`}
      >
        <Wallet className="h-5 w-5" />
      </div>
      <span
        className={`text-lg font-bold tracking-tight ${
          inverted ? 'text-white' : 'text-slate-900'
        }`}
      >
        Expense<span className={inverted ? 'text-blue-400' : 'text-blue-600'}>Manager</span>
      </span>
    </Link>
  );
}
