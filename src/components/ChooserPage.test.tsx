import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import ChooserPage from './ChooserPage'
import { ThemeProvider } from '../theme/ThemeProvider'
import { AuthProvider } from '../contexts/AuthContext'
import { GamificationProvider } from '../contexts/GamificationContext'
import { ProgressProvider } from '../contexts/ProgressContext'

function renderChooser() {
  return render(
    <ThemeProvider>
      <MemoryRouter>
        <AuthProvider>
          <ProgressProvider>
            <GamificationProvider>
              <ChooserPage />
            </GamificationProvider>
          </ProgressProvider>
        </AuthProvider>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('ChooserPage', () => {
  it('introduces the product, says how a page works, and routes to both real destinations', () => {
    renderChooser()
    expect(screen.getByRole('heading', { name: /Learn AI from first principles\.\s*Stay ahead of the curve\./i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Practice interview questions/i })).toBeInTheDocument()
    const learnLink = screen.getAllByRole('link', { name: /Start learning/i })[0]
    const interviewLink = screen.getByRole('link', { name: /Practise interviews/i })
    expect(learnLink).toHaveAttribute('href', '/learn')
    expect(interviewLink).toHaveAttribute('href', '/interview')
  })

  it('states exact page and problem counts, with no inflating "+"', () => {
    renderChooser()
    const counts = screen.getByRole('list', { name: 'What is on the site' })
    for (const label of ['step-by-step topics', 'practice problems', 'interview questions']) {
      expect(counts.textContent).toMatch(new RegExp(`\\d+ ?${label}`))
    }
    expect(within(counts).getByRole('link', { name: /interview questions/ })).toHaveAttribute('href', '/interview/questions')
    expect(screen.queryByText(/\d+\+/)).not.toBeInTheDocument()
  })

  it('no longer embeds the practice playground (it lives on /practice)', () => {
    renderChooser()
    expect(screen.queryByRole('heading', { name: /Practice the algorithms you just learned/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Run/i })).not.toBeInTheDocument()
  })
})
