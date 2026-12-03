import React from 'react';
import { formatMacAddress } from '../../utils/formatters';
import { isRandomizedMac, resolveMacVendor } from '../../utils/macVendor';

interface MacBadgeProps {
  mac?: string | null;
  vendor?: string | null;
  isRandomized?: boolean;
  showVendor?: boolean;
  showBadge?: boolean;
  className?: string;
}

/**
 * Renders a MAC address alongside its resolved IEEE OUI hardware vendor name.
 * If the MAC address is locally administered (randomized / private address),
 * an orange "Randomized" badge is displayed.
 */
export const MacBadge: React.FC<MacBadgeProps> = ({
  mac,
  vendor,
  isRandomized,
  showVendor = true,
  showBadge = true,
  className = '',
}) => {
  if (!mac || mac.trim() === '' || mac === '—' || mac === '-') {
    return <span className={`font-mono text-slate-500 ${className}`}>—</span>;
  }

  const randomized = isRandomized ?? isRandomizedMac(mac);
  const resolvedVendor = vendor || resolveMacVendor(mac);

  return (
    <div className={`inline-flex items-center gap-1.5 flex-wrap ${className}`}>
      <span className="font-mono text-slate-200">
        {formatMacAddress(mac)}
      </span>

      {showVendor && resolvedVendor && (
        <span
          className="text-[11px] text-slate-400 font-sans truncate max-w-[150px]"
          title={resolvedVendor}
        >
          ({resolvedVendor})
        </span>
      )}

      {showBadge && randomized && (
        <span
          className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/35 font-sans tracking-wide"
          title="Locally Administered / Private Randomized MAC"
        >
          Randomized
        </span>
      )}
    </div>
  );
};
