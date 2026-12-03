import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { makeAlert } from '../test/fixtures';

const list = vi.hoisted(() => vi.fn());
vi.mock('../services/alertService', () => ({ alertService: { list } }));

import { AlertsPage } from './AlertsPage';

const alerts = [
  makeAlert({ id: '1', deviceName: 'gateway-box', severity: 'CRITICAL', status: 'NEW', sourceIp: '192.168.1.1' }),
  makeAlert({ id: '2', deviceName: 'laptop-ann', severity: 'LOW', status: 'RESOLVED', alertType: 'UNKNOWN_DEVICE_DETECTED', sourceIp: '192.168.1.40', observedMac: 'DD:00:00:00:00:04' }),
  makeAlert({ id: '3', deviceName: 'phone-bob', severity: 'HIGH', status: 'INVESTIGATING', alertType: 'RAPID_MAPPING_CHANGE', sourceIp: '192.168.1.77', observedMac: 'EE:00:00:00:00:05' }),
];

const renderPage = () => render(<MemoryRouter><AlertsPage /></MemoryRouter>);

describe('AlertsPage', () => {
  beforeEach(() => list.mockReset());

  it('lists every alert returned by the service', async () => {
    list.mockResolvedValue(alerts);
    renderPage();
    expect(await screen.findByText('gateway-box')).toBeInTheDocument();
    expect(screen.getByText('laptop-ann')).toBeInTheDocument();
    expect(screen.getByText('phone-bob')).toBeInTheDocument();
  });

  it('filters by search text (IP)', async () => {
    list.mockResolvedValue(alerts);
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('gateway-box');
    await user.type(screen.getByLabelText('Search alerts'), '192.168.1.77');
    expect(screen.getByText('phone-bob')).toBeInTheDocument();
    expect(screen.queryByText('gateway-box')).not.toBeInTheDocument();
  });

  it('filters by severity', async () => {
    list.mockResolvedValue(alerts);
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('gateway-box');
    await user.selectOptions(screen.getByLabelText('Severity'), 'CRITICAL');
    expect(screen.getByText('gateway-box')).toBeInTheDocument();
    expect(screen.queryByText('laptop-ann')).not.toBeInTheDocument();
  });

  it('filters by status', async () => {
    list.mockResolvedValue(alerts);
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('gateway-box');
    await user.selectOptions(screen.getByLabelText('Status'), 'RESOLVED');
    expect(screen.getByText('laptop-ann')).toBeInTheDocument();
    expect(screen.queryByText('phone-bob')).not.toBeInTheDocument();
  });

  it('shows an empty state instead of a blank table when nothing matches', async () => {
    list.mockResolvedValue(alerts);
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('gateway-box');
    await user.type(screen.getByLabelText('Search alerts'), 'no-such-device');
    expect(screen.getByText('No Security Alerts')).toBeInTheDocument();
    expect(screen.getByText(/no suspicious activity has been detected/i)).toBeInTheDocument();
  });

  it('shows an error state with a working retry', async () => {
    list.mockRejectedValueOnce(new Error('Unable to reach the server.')).mockResolvedValueOnce(alerts);
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to reach the server.');
    await user.click(screen.getByRole('button', { name: /retry/i }));
    await waitFor(() => expect(screen.getByText('gateway-box')).toBeInTheDocument());
  });
});
