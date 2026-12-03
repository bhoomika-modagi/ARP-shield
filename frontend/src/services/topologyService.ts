import { TopologyData } from '../types';
import { env } from '../config/env';
import { apiClient, unwrap } from './apiClient';
import { alertService } from './alertService';
import { deviceService } from './deviceService';
import { buildTopology } from '../utils/topologyBuild';

export const topologyService = {
  async get(): Promise<TopologyData> {
    if (!env.useMockData) return unwrap<TopologyData>(apiClient.get('/network/topology'));
    const [devices, alerts] = await Promise.all([deviceService.list(), alertService.list()]);
    return buildTopology(devices, alerts);
  },
};
