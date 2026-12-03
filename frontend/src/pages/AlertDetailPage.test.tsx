import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { makeAlert } from '../test/fixtures';

const mocks = vi.hoisted(() => ({ getById: vi.fn(), transition: vi.fn(), addToast: vi.fn(), role: 'ANALYST' as 'ADMIN' | 'ANALYST' | 'VIEWER' }));
vi.mock('../services/alertService', () => ({ alertService: { getById: mocks.getById, transition: mocks.transition } }));
vi.mock('../context/ToastContext', () => ({ useToast: () => ({ addToast: mocks.addToast }) }));
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { id: '1', name: 'Ann', email: 'ann@arpshield.local', role: mocks.role } }),
}));

import { AlertDetailPage } from './AlertDetailPage';

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/alerts/1']}>
      <Routes>
        <Route path="/alerts/:id" element={<AlertDetailPage />} />
        <Route path="/alerts" element={<div>ALERT LIST</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('AlertDetailPage', () => {
  beforeEach(() => {
    mocks.getById.mockReset();
    mocks.transition.mockReset();
    mocks.addToast.mockReset();
    mocks.role = 'ANALYST';
  });

  it('shows the evidence and uses cautious wording about the risk score', async () => {
    mocks.getById.mockResolvedValue(makeAlert());
    renderPage();
    expect(await screen.findByText('Possible Gateway MAC Change')).toBeInTheDocument();
    expect(screen.getByText(/not proof of malicious intent/i)).toBeInTheDocument();
    // the baseline MAC is shown in both the expected-mapping card and the evidence list
    expect(screen.getAllByText('AA:BB:CC:11:22:33').length).toBeGreaterThan(0);
  });

  it('labels demo alerts as DEMO EVENT', async () => {
    mocks.getById.mockResolvedValue(makeAlert({ isDemo: true }));
    renderPage();
    expect(await screen.findByText('DEMO EVENT')).toBeInTheDocument();
  });

  it('enables only the actions the status machine allows (NEW cannot be resolved directly)', async () => {
    mocks.getById.mockResolvedValue(makeAlert({ status: 'NEW' }));
    renderPage();
    await screen.findByText('Possible Gateway MAC Change');
    expect(screen.getByRole('button', { name: /acknowledge/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /start investigation/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /resolve/i })).toBeDisabled();
  });

  it('runs a transition as the signed-in user and shows the new status', async () => {
    mocks.getById.mockResolvedValue(makeAlert({ status: 'NEW' }));
    mocks.transition.mockResolvedValue(makeAlert({ status: 'ACKNOWLEDGED' }));
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: /acknowledge/i }));
    await waitFor(() => expect(mocks.transition).toHaveBeenCalledWith('1', 'acknowledge', 'ann@arpshield.local'));
    expect(mocks.addToast).toHaveBeenCalledWith('success', 'Alert updated', expect.stringContaining('Acknowledged'));
  });

  it('shows a friendly error when the action fails', async () => {
    mocks.getById.mockResolvedValue(makeAlert({ status: 'NEW' }));
    mocks.transition.mockRejectedValue(new Error('Cannot move an alert from RESOLVED to ACKNOWLEDGED.'));
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: /acknowledge/i }));
    await waitFor(() => expect(mocks.addToast).toHaveBeenCalledWith('error', 'Action failed', expect.stringContaining('Cannot move')));
  });

  it('gives a viewer read-only access: no action buttons, an explanation instead', async () => {
    mocks.role = 'VIEWER';
    mocks.getById.mockResolvedValue(makeAlert());
    renderPage();
    await screen.findByText('Possible Gateway MAC Change');
    expect(screen.queryByRole('button', { name: /acknowledge/i })).not.toBeInTheDocument();
    expect(screen.getByText(/cannot change their status/i)).toBeInTheDocument();
  });

  it('says so when the alert does not exist', async () => {
    mocks.getById.mockResolvedValue(null);
    renderPage();
    expect(await screen.findByText('Alert not found')).toBeInTheDocument();
  });
});
