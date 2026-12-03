import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }));

import { useAuth } from '../context/AuthContext';
import { ProtectedRoute } from './ProtectedRoute';

const auth = (value: { isLoading?: boolean; isAuthenticated?: boolean; role?: 'ADMIN' | 'ANALYST' | 'VIEWER' }) =>
  vi.mocked(useAuth).mockReturnValue({
    isLoading: value.isLoading ?? false,
    isAuthenticated: value.isAuthenticated ?? false,
    user: value.role ? { id: '1', name: 'T', email: 't@x', role: value.role } : null,
  } as never);

function renderAt(path: string, permission?: 'users:manage') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<div>LOGIN PAGE</div>} />
        <Route path="/dashboard" element={<div>DASHBOARD PAGE</div>} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute permission={permission}>
              <div>SECRET ADMIN</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  it('sends anonymous visitors to the login page', () => {
    auth({ isAuthenticated: false });
    renderAt('/admin');
    expect(screen.getByText('LOGIN PAGE')).toBeInTheDocument();
    expect(screen.queryByText('SECRET ADMIN')).not.toBeInTheDocument();
  });

  it('renders the page for an authenticated user without a permission requirement', () => {
    auth({ isAuthenticated: true, role: 'VIEWER' });
    renderAt('/admin');
    expect(screen.getByText('SECRET ADMIN')).toBeInTheDocument();
  });

  it('keeps a viewer out of a permission-gated route and returns them to the dashboard', () => {
    auth({ isAuthenticated: true, role: 'VIEWER' });
    renderAt('/admin', 'users:manage');
    expect(screen.getByText('DASHBOARD PAGE')).toBeInTheDocument();
    expect(screen.queryByText('SECRET ADMIN')).not.toBeInTheDocument();
  });

  it('keeps an analyst out of user administration', () => {
    auth({ isAuthenticated: true, role: 'ANALYST' });
    renderAt('/admin', 'users:manage');
    expect(screen.queryByText('SECRET ADMIN')).not.toBeInTheDocument();
  });

  it('lets an administrator into user administration', () => {
    auth({ isAuthenticated: true, role: 'ADMIN' });
    renderAt('/admin', 'users:manage');
    expect(screen.getByText('SECRET ADMIN')).toBeInTheDocument();
  });

  it('does not decide anything while the session is still loading', () => {
    auth({ isLoading: true });
    renderAt('/admin');
    expect(screen.queryByText('LOGIN PAGE')).not.toBeInTheDocument();
    expect(screen.queryByText('SECRET ADMIN')).not.toBeInTheDocument();
  });
});
