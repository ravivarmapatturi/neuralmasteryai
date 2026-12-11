import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, beforeEach } from 'vitest'
import ProfilePage from './ProfilePage'
import { ThemeProvider } from '../theme/ThemeProvider'
import { AuthProvider } from '../contexts/AuthContext'
import { GamificationProvider } from '../contexts/GamificationContext'
import { ProgressProvider } from '../contexts/ProgressContext'
import { InterviewLearningProvider } from '../contexts/InterviewLearningContext'
import { FocusTimerProvider } from '../contexts/FocusTimerContext'
import practice from '../data/interviewPractice.json'

const TOTAL_Q = (practice.topics as { questions: unknown[] }[]).reduce((n, t) => n + t.questions.length, 0)

function renderProfile() {
  return render(
    <ThemeProvider>
      <MemoryRouter>
        <AuthProvider>
          <ProgressProvider>
            <GamificationProvider>
              <InterviewLearningProvider>
                <FocusTimerProvider>
                  <ProfilePage />
                </FocusTimerProvider>
              </InterviewLearningProvider>
            </GamificationProvider>
          </ProgressProvider>
        </AuthProvider>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('ProfilePage', () => {
  beforeEach(() => window.localStorage.clear())

  it('shows Learn and Interview progress with real totals for a new visitor', () => {
    renderProfile()
    expect(screen.getByRole('heading', { name: 'Learn' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Interview' })).toBeInTheDocument()
    expect(screen.getByText(new RegExp(`of ${TOTAL_Q.toLocaleString()} questions practised`))).toBeInTheDocument()
    expect(screen.getAllByText('0%').length).toBe(2)
  })

  it('offers the next step for each track', () => {
    renderProfile()
    expect(screen.getByRole('link', { name: /Start learning/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Start practising/ }).getAttribute('href')).toBe('/interview')
  })

  it('shows focus hours, progress by area, activity and badges', () => {
    renderProfile()
    expect(screen.getByRole('heading', { name: 'Focus' })).toBeInTheDocument()
    expect(screen.getByText('Learn by area')).toBeInTheDocument()
    expect(screen.getByText('Interview by area')).toBeInTheDocument()
    expect(screen.getByText('Activity')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'See all badges' })).toBeInTheDocument()
    expect(screen.queryByText(/sessions completed/)).not.toBeInTheDocument()
  })
})
