import React, { useContext, useState } from 'react';
import { RefreshCw, Server } from 'lucide-react';
import { deviceService } from '../../services/deviceService';
import { ToastContext } from '../../context/ToastContext';
import { env } from '../../config/env';

interface Props {
  /** Numeric or string device ID */
  deviceId: string;
  /** Current stored hostname (may be empty / null) */
  hostname?: string | null;
  /** The IP address displayed as secondary label */
  ipAddress: string;
  /** Compact single-line layout when true (default: false = stacked) */
  inline?: boolean;
  /** Called when a fresh hostname is resolved so the parent can update state */
  onResolved?: (hostname: string) => void;
}

/**
 * Renders a human-readable hostname next to (or above) an IP address.
 *
 * - When no hostname is stored, shows a subtle "Resolve" button.
 * - Clicking it triggers a live DNS lookup via the backend and then
 *   calls onResolved() with the result so the parent can refresh.
 * - A small spinner is shown while resolving.
 */
export const HostnameBadge: React.FC<Props> = ({
  deviceId,
  hostname,
  ipAddress,
  inline = false,
  onResolved,
}) => {
  const [resolving, setResolving] = useState(false);
  // Safely consume the toast context — HostnameBadge may be rendered outside
  // a ToastProvider (e.g. in unit tests), so we fall back to a silent no-op
  // rather than throwing and crashing the entire render tree.
  const toastCtx = useContext(ToastContext);
  const addToast = toastCtx?.addToast ?? (() => {});

  const handleResolve = async (e: React.MouseEvent) => {
    e.stopPropagation(); // don't bubble to row-click in tables
    if (resolving) return;
    setResolving(true);
    try {
      const result = await deviceService.resolveHostname(deviceId);
      if (result.hostname) {
        addToast('success', 'Hostname Resolved', `${ipAddress} → ${result.hostname}`);
        onResolved?.(result.hostname);
      } else {
        addToast('info', 'No Hostname Found', `No PTR record exists for ${ipAddress}.`);
      }
    } catch {
      addToast('error', 'Resolution Failed', 'Could not reach the DNS resolver.');
    } finally {
      setResolving(false);
    }
  };

  /* ---- inline variant ------------------------------------------- */
  if (inline) {
    return (
      <span className="flex items-center gap-1.5 min-w-0">
        <span className="font-mono text-cyan-400 text-xs shrink-0">{ipAddress}</span>
        {hostname ? (
          <span className="text-slate-400 text-[10px] truncate" title={hostname}>
            ({hostname})
          </span>
        ) : (
          !env.useMockData && (
            <button
              onClick={handleResolve}
              disabled={resolving}
              title="Resolve hostname via DNS"
              className="flex items-center gap-0.5 text-[10px] text-slate-500 hover:text-cyan-400 transition-colors"
            >
              <RefreshCw className={`w-2.5 h-2.5 ${resolving ? 'animate-spin' : ''}`} />
              <span>{resolving ? 'Resolving…' : 'Resolve'}</span>
            </button>
          )
        )}
      </span>
    );
  }

  /* ---- stacked variant (default for table cells) ---------------- */
  return (
    <div className="flex flex-col min-w-0">
      {hostname ? (
        <>
          <span className="flex items-center gap-1 text-slate-100 font-semibold text-xs truncate" title={hostname}>
            <Server className="w-3 h-3 text-cyan-500 shrink-0" />
            <span className="truncate">{hostname}</span>
          </span>
          <span className="font-mono text-[10px] text-cyan-400 mt-0.5">{ipAddress}</span>
        </>
      ) : (
        <>
          <span className="font-mono text-cyan-400 text-xs">{ipAddress}</span>
          {!env.useMockData && (
            <button
              onClick={handleResolve}
              disabled={resolving}
              title="Resolve hostname via DNS"
              className="flex items-center gap-1 mt-0.5 text-[10px] text-slate-500 hover:text-cyan-400 transition-colors w-fit"
            >
              <RefreshCw className={`w-2.5 h-2.5 ${resolving ? 'animate-spin' : ''}`} />
              <span>{resolving ? 'Resolving…' : 'Resolve DNS'}</span>
            </button>
          )}
        </>
      )}
    </div>
  );
};
