import { describe, expect, it, vi, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { axe } from 'vitest-axe'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider } from '../../theme/ThemeProvider'

import { Navbar } from '../Navbar'
import { AuthProvider } from '../../auth/AuthProvider'
import type { AuthApi } from '../../api/authApi'
import type { AuthUserProfile } from '../../types/auth'

// jsdom does not implement window.matchMedia; mock it for the Navbar component
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(() => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })),
})

const TEST_USER: AuthUserProfile = {
  id: '11111111-1111-1111-1111-111111111111',
  email: 'learner@example.com',
  firstName: 'Ada',
  lastName: 'Lovelace',
  roles: ['STUDENT'],
}

function makeApi(
  roles: string[],
  user: AuthUserProfile = TEST_USER,
): AuthApi {
  return {
    me: vi.fn(async () => user),
    permissions: vi.fn(async () => ({
      subject: user.email,
      authorities: roles,
    })),
    login: vi.fn(async () => ({})),
    register: vi.fn(async () => ({})),
    logout: vi.fn(),
  } as unknown as AuthApi
}

afterEach(() => {
  cleanup()
})

describe('Navbar accessibility (WCAG 2.2 AA)', () => {
  it('has no axe violations for a student user', async () => {
    const { container } = render(
      <ThemeProvider initialPreference="light">
        <MemoryRouter>
          <AuthProvider api={makeApi(['STUDENT'])}>
            <Navbar />
          </AuthProvider>
        </MemoryRouter>
      </ThemeProvider>,
    )
    const results = await axe(container)
    expect(results.violations).toHaveLength(0)
  })

  it('has no axe violations for an admin user', async () => {
    const { container } = render(
      <ThemeProvider initialPreference="light">
        <MemoryRouter>
          <AuthProvider api={makeApi(['ADMIN'])}>
            <Navbar />
          </AuthProvider>
        </MemoryRouter>
      </ThemeProvider>,
    )
    const results = await axe(container)
    expect(results.violations).toHaveLength(0)
  })
})
