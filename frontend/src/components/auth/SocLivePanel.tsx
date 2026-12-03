import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Activity, Server, Database, ShieldCheck } from 'lucide-react';

const SECURITY_LOGS = [
  '> [INFO] Initializing ARP inspection engine...',
  '> [PASS] MySQL Database connected successfully.',
  '> [SCAN] Monitoring Subnet 192.168.1.0/24...',
  '> [SECURE] Zero-Trust Baseline Active.',
  '> [WEBSOCKET] Listening for real-time threats...',
  '> [READY] System fully operational.',
];

export const LiveSocTerminal: React.FC = () => {
  const [completedLines, setCompletedLines] = useState<string[]>([]);
  const [currentLine, setCurrentLine] = useState<string>('');
  const [lineIndex, setLineIndex] = useState<number>(0);
  const [charIndex, setCharIndex] = useState<number>(0);
  const [isPausedAtEnd, setIsPausedAtEnd] = useState<boolean>(false);
  const terminalScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // End of full cycle pause before repeating
    if (isPausedAtEnd) {
      const resetTimer = setTimeout(() => {
        setCompletedLines([]);
        setCurrentLine('');
        setLineIndex(0);
        setCharIndex(0);
        setIsPausedAtEnd(false);
      }, 3500);
      return () => clearTimeout(resetTimer);
    }

    const targetLine = SECURITY_LOGS[lineIndex];
    if (!targetLine) return;

    // Type next character
    if (charIndex < targetLine.length) {
      const charTimer = setTimeout(() => {
        setCurrentLine(targetLine.slice(0, charIndex + 1));
        setCharIndex((prev) => prev + 1);
      }, 28);
      return () => clearTimeout(charTimer);
    }

    // Line completed
    if (charIndex === targetLine.length) {
      if (lineIndex < SECURITY_LOGS.length - 1) {
        const nextLineTimer = setTimeout(() => {
          setCompletedLines((prev) => [...prev, targetLine]);
          setCurrentLine('');
          setLineIndex((prev) => prev + 1);
          setCharIndex(0);
        }, 450);
        return () => clearTimeout(nextLineTimer);
      } else {
        const endPauseTimer = setTimeout(() => {
          setCompletedLines((prev) => [...prev, targetLine]);
          setCurrentLine('');
          setIsPausedAtEnd(true);
        }, 450);
        return () => clearTimeout(endPauseTimer);
      }
    }
  }, [lineIndex, charIndex, isPausedAtEnd]);

  useEffect(() => {
    if (terminalScrollRef.current) {
      terminalScrollRef.current.scrollTop = terminalScrollRef.current.scrollHeight;
    }
  }, [completedLines, currentLine]);

  return (
    <div className="w-full rounded-2xl bg-slate-950/95 border border-slate-800/90 shadow-2xl overflow-hidden backdrop-blur-md flex flex-col">
      {/* macOS Style Window Header */}
      <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800/80 flex items-center justify-between select-none">
        <div className="flex items-center gap-2">
          {/* Traffic Light Dots */}
          <span
            className="w-3 h-3 rounded-full bg-[#ff5f56] border border-[#e0443e]/60 shadow-[0_0_6px_rgba(255,95,86,0.35)]"
            title="Close"
          />
          <span
            className="w-3 h-3 rounded-full bg-[#ffbd2e] border border-[#dea123]/60 shadow-[0_0_6px_rgba(255,189,46,0.35)]"
            title="Minimize"
          />
          <span
            className="w-3 h-3 rounded-full bg-[#27c93f] border border-[#1aab29]/60 shadow-[0_0_6px_rgba(39,201,63,0.35)]"
            title="Maximize"
          />
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-mono font-medium text-slate-400">
          <Terminal className="w-3.5 h-3.5 text-cyan-400" />
          <span>soc-terminal@arp-shield:~</span>
        </div>

        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-950/50 border border-emerald-500/30 text-[10px] font-mono text-emerald-400 font-semibold tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          <span>LIVE</span>
        </div>
      </div>

      {/* Terminal Output Body */}
      <div
        ref={terminalScrollRef}
        className="p-4 sm:p-5 font-mono text-xs sm:text-[13px] leading-relaxed text-[#10f57a] bg-gradient-to-b from-slate-950 to-[#02050b] min-h-[195px] max-h-[220px] overflow-y-auto space-y-1.5 [text-shadow:0_0_8px_rgba(16,245,122,0.4)]"
      >
        {completedLines.map((log, idx) => (
          <div key={idx} className="flex items-start">
            <span>{log}</span>
          </div>
        ))}

        {currentLine && (
          <div className="flex items-start">
            <span>{currentLine}</span>
            <span className="inline-block w-2 h-4 ml-0.5 align-middle bg-[#10f57a] animate-pulse shadow-[0_0_8px_#10f57a]" />
          </div>
        )}

        {!currentLine && !isPausedAtEnd && (
          <div className="flex items-start">
            <span className="inline-block w-2 h-4 bg-[#10f57a] animate-pulse shadow-[0_0_8px_#10f57a]" />
          </div>
        )}

        {isPausedAtEnd && (
          <div className="flex items-center gap-1.5 pt-1 text-[11px] text-emerald-400/80 font-mono">
            <span>&gt; [READY] Continuous baseline lock verified</span>
            <span className="inline-block w-2 h-3.5 bg-[#10f57a] animate-pulse shadow-[0_0_8px_#10f57a]" />
          </div>
        )}
      </div>
    </div>
  );
};

export const SystemStatusWidget: React.FC = () => {
  const statusItems = [
    {
      id: 'api',
      label: 'Backend API',
      status: 'Online',
      icon: Server,
    },
    {
      id: 'db',
      label: 'Database',
      status: 'Connected',
      icon: Database,
    },
    {
      id: 'engine',
      label: 'Threat Engine',
      status: 'Active',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="w-full rounded-2xl bg-slate-950/70 border border-slate-800/80 p-4 sm:p-5 backdrop-blur-md space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
        <div className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[11px] font-mono font-semibold tracking-wider text-slate-300 uppercase">
            System Status
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          ALL SYSTEMS OPERATIONAL
        </span>
      </div>

      {/* Status Indicators List */}
      <div className="space-y-2">
        {statusItems.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/60 hover:border-slate-700/60 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                {/* Glowing Green Indicator */}
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 shadow-[0_0_10px_#10b981]" />
                </span>
                <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-xs font-semibold text-slate-200">
                  {item.label}: <span className="text-emerald-400 font-mono">{item.status}</span>
                </span>
              </div>

              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20">
                {item.status.toUpperCase()}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const SocRightPanel: React.FC = () => {
  return (
    <div className="hidden lg:flex flex-col justify-between p-8 sm:p-10 bg-gradient-to-br from-slate-950 via-slate-900/95 to-slate-950 border-l border-slate-800/80 relative space-y-6">
      <div className="space-y-6">
        {/* Top Section: Live SOC Terminal */}
        <LiveSocTerminal />

        {/* Bottom Section: System Status Widget */}
        <SystemStatusWidget />
      </div>

      {/* Security watermark footer */}
      <div className="text-[11px] text-slate-500 font-mono flex items-center justify-between border-t border-slate-800/60 pt-4">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          Real-Time Threat Detection Active
        </span>
        <span>Subnet 192.168.1.0/24</span>
      </div>
    </div>
  );
};
