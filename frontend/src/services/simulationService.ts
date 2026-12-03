import { apiClient, unwrap } from './apiClient';
import { env } from '../config/env';
import { websocketService } from './websocketService';
import { monitoringService } from './monitoringService';

export type SimulationScenario = 'mitm' | 'ip-conflict' | 'arp-storm' | 'mac-hopper';

export interface SimulationResult {
  scenario: string;
  alertId: string;
  title: string;
  severity: string;
  riskScore: number;
  [key: string]: unknown;
}

export const simulationService = {
  async simulate(scenario: SimulationScenario): Promise<SimulationResult> {
    if (env.useMockData) {
      websocketService.emitScenarioAlert(scenario);
      monitoringService.bumpEventsMock();
      return {
        scenario,
        alertId: `sim_${Date.now()}`,
        title: `Simulated ${scenario.toUpperCase()} Triggered`,
        severity: scenario === 'mitm' ? 'CRITICAL' : 'HIGH',
        riskScore: scenario === 'mitm' ? 95 : 80,
      };
    }

    return unwrap<SimulationResult>(apiClient.post(`/simulation/${scenario}`));
  },
};
