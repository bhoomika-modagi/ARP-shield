import React, { useState } from 'react';
import {
  ShieldAlert,
  Flame,
  Copy,
  Zap,
  Shuffle,
  ChevronDown,
  ChevronUp,
  Loader2,
  Sparkles,
  PlayCircle,
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { simulationService, SimulationScenario } from '../../services/simulationService';
import { toErrorMessage } from '../../services/apiClient';
import { speak } from '../../utils/speech';

interface ScenarioConfig {
  id: SimulationScenario;
  name: string;
  tagline: string;
  badge: string;
  badgeColor: string;
  icon: React.ReactNode;
  hint: string;
}

const SCENARIO_SCRIPTS: Record<SimulationScenario, string> = {
  mitm: 'Warning. Man in the middle attack detected. The hacker is spoofing the router IP. System has identified a MAC address mismatch.',
  'ip-conflict': 'Warning. IP conflict detected. Two devices are claiming the same IP address.',
  'arp-storm': 'Warning. ARP storm detected. High frequency traffic flood on the network.',
  'mac-hopper': 'Warning. MAC hopper detected. A device is rapidly changing its IP mapping.',
};

const SCENARIOS: ScenarioConfig[] = [
  {
    id: 'mitm',
    name: 'MitM / Gateway Spoof',
    tagline: 'Attacker claims router MAC',
    badge: 'CRITICAL 95',
    badgeColor: 'bg-red-500/20 text-red-400 border-red-500/40',
    icon: <ShieldAlert className="w-4 h-4 text-red-400" />,
    hint: 'Broadcasts fake ARP replies claiming gateway IP 192.168.1.1',
  },
  {
    id: 'ip-conflict',
    name: 'IP Conflict',
    tagline: 'Two devices claim same IP',
    badge: 'HIGH 75',
    badgeColor: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
    icon: <Copy className="w-4 h-4 text-amber-400" />,
    hint: 'Simultaneous ARP ownership for IP 192.168.1.105',
  },
  {
    id: 'arp-storm',
    name: 'ARP Storm',
    tagline: 'High-frequency burst flood',
    badge: 'HIGH 80',
    badgeColor: 'bg-orange-500/20 text-orange-400 border-orange-500/40',
    icon: <Zap className="w-4 h-4 text-orange-400" />,
    hint: 'Flood of 480 req/min exceeding safety thresholds',
  },
  {
    id: 'mac-hopper',
    name: 'MAC Hopper',
    tagline: 'Rapidly cycling IP mapping',
    badge: 'HIGH 85',
    badgeColor: 'bg-purple-500/20 text-purple-400 border-purple-500/40',
    icon: <Shuffle className="w-4 h-4 text-purple-400" />,
    hint: 'Single MAC rapidly cycling across 4 different IPs',
  },
];

export const SimulationPanel: React.FC = () => {
  const { addToast } = useToast();
  const [isExpanded, setIsExpanded] = useState(true);
  const [activeScenario, setActiveScenario] = useState<SimulationScenario | null>(null);

  const handleSimulate = async (scenario: ScenarioConfig) => {
    setActiveScenario(scenario.id);
    const alertScript = SCENARIO_SCRIPTS[scenario.id];
    if (alertScript) {
      speak(alertScript, 1.1);
    }
    try {
      const res = await simulationService.simulate(scenario.id);
      addToast(
        'info',
        `Simulated ${scenario.name} Injected`,
        `Attack candidate dispatched to detection pipeline. Real-time alerts and topology updating.`
      );
    } catch (err) {
      addToast('error', `Simulation Failed`, toErrorMessage(err));
    } finally {
      setActiveScenario(null);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 max-w-sm w-full transition-all duration-300">
      <div className="rounded-2xl bg-[#090d14]/95 backdrop-blur-xl border border-cyan-500/40 shadow-2xl shadow-cyan-950/50 overflow-hidden">
        {/* Header Bar */}
        <div className="px-4 py-3 bg-gradient-to-r from-cyan-950/60 via-slate-900 to-slate-950 border-b border-cyan-500/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
            </span>
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <h3 className="text-xs font-mono font-bold tracking-wider text-cyan-300 uppercase">
                Attack Simulation Runner
              </h3>
            </div>
            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
              DEMO
            </span>
          </div>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 rounded-md text-slate-400 hover:text-cyan-300 hover:bg-slate-800/80 transition-colors"
            title={isExpanded ? 'Minimize simulation panel' : 'Expand simulation panel'}
          >
            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>

        {/* Collapsible Content */}
        {isExpanded && (
          <div className="p-3.5 space-y-2">
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              Trigger simulated attacks during presentations without needing a live attacker on the network.
            </p>

            <div className="grid grid-cols-1 gap-2 pt-1">
              {SCENARIOS.map((sc) => {
                const isLoading = activeScenario === sc.id;
                return (
                  <button
                    key={sc.id}
                    onClick={() => handleSimulate(sc)}
                    disabled={activeScenario !== null}
                    className="group relative text-left p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 hover:border-cyan-500/50 hover:bg-slate-900/90 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        {isLoading ? (
                          <Loader2 className="w-4 h-4 text-cyan-400 animate-spin shrink-0" />
                        ) : (
                          <div className="p-1 rounded-lg bg-slate-900 border border-slate-800 group-hover:border-cyan-500/40 transition-colors">
                            {sc.icon}
                          </div>
                        )}
                        <span className="text-xs font-bold font-mono text-slate-200 group-hover:text-cyan-300 transition-colors truncate">
                          {sc.name}
                        </span>
                      </div>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border shrink-0 ${sc.badgeColor}`}>
                        {sc.badge}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 pl-7 font-mono">
                      <span className="truncate">{sc.tagline}</span>
                      <span className="text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 shrink-0">
                        Inject <PlayCircle className="w-2.5 h-2.5 ml-0.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-1 flex items-center justify-between text-[9px] font-mono text-slate-500">
              <span>Pipeline: AlertIngest &rarr; STOMP &rarr; UI</span>
              <span className="text-emerald-400">• Realtime sync</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
