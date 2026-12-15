import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Route } from '../routes/index'
import { getSessions, parseMaximum, programs } from './programs'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('powerlifting plan', () => {
  const maximums = { squat: 120, bench: 80, deadlift: 150 }

  it('accepts comma and dot decimal notation and rejects invalid maximums', () => {
    expect(parseMaximum(' 87,5 ')).toBe(87.5)
    expect(parseMaximum('112.25')).toBe(112.25)
    for (const invalid of ['', '0', '-5', '1e3', '70kg', '1001', '1.234']) {
      expect(parseMaximum(invalid)).toBeNull()
    }
  })

  it('calculates each lift from its own maximum and rounds down by the selected step', () => {
    const firstWeek = getSessions(programs[0], 0, maximums, 2.5)
    expect(firstWeek[0][1]).toMatchObject({ lift: 'bench', sets: 5, percent: 50, weight: 40 })
    expect(firstWeek[1][1]).toMatchObject({ lift: 'deadlift', sets: 1, percent: 50, weight: 75 })
    expect(getSessions(programs[0], 1, maximums, 2.5)[0][0].weight).toBe(62.5)
    expect(getSessions(programs[0], 1, maximums, 1)[0][0].weight).toBe(63)
  })

  it('uses 90% of 1RM before applying Wendler’s per-set percentages', () => {
    const benchDay = getSessions(programs[1], 2, maximums, 2.5)[1]
    expect(benchDay.map(({ reps, percent, weight }) => [reps, percent, weight])).toEqual([
      [5, 67.5, 52.5], [3, 76.5, 60], [1, 85.5, 67.5],
    ])
    expect(benchDay[2].plus).toBe(true)
    expect(getSessions(programs[1], 3, maximums, 2.5)[1].some(({ plus }) => plus)).toBe(false)
  })

  it('includes 24 four-day weeks, deloads, and separate final singles for each lift', () => {
    const longCycle = programs[3]
    expect(longCycle.weeks).toHaveLength(24)
    expect(longCycle.weeks.every(({ days }) => days.length === 4)).toBe(true)
    expect(longCycle.weeks.flatMap(({ deload }, index) => deload ? [index + 1] : [])).toEqual([4, 8, 12, 16, 20])
    expect(getSessions(longCycle, 0, maximums, 2.5)[0][0]).toMatchObject({ sets: 4, reps: 6, percent: 60 })
    expect(getSessions(longCycle, 23, maximums, 2.5)[3]).toMatchObject([
      { lift: 'squat', sets: 1, reps: 1, percent: 90, weight: 107.5 },
      { lift: 'bench', sets: 1, reps: 1, percent: 90, weight: 70 },
      { lift: 'deadlift', sets: 1, reps: 1, percent: 90, weight: 135 },
    ])
  })

  it('filters the catalog and opens the final week in the calculated plan', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    const Home = Route.options.component!
    const user = userEvent.setup()
    render(<Home />)

    await user.click(screen.getByRole('button', { name: 'Продвинутый' }))
    expect(screen.getAllByRole('article')).toHaveLength(1)
    await user.selectOptions(screen.getByLabelText('Программа'), 'peak')
    await user.type(screen.getByLabelText('Присед'), '120')
    await user.type(screen.getByLabelText('Жим лёжа'), '80')
    await user.type(screen.getByLabelText('Становая тяга'), '150')
    await user.click(screen.getByRole('button', { name: 'Рассчитать план' }))

    const weekPicker = screen.getByRole('combobox', { name: 'Неделя тренировок' })
    expect(within(weekPicker).getAllByRole('option')).toHaveLength(24)
    await user.selectOptions(weekPicker, '23')
    expect(screen.getByRole('heading', { name: 'Неделя 24 · Контрольные одиночные подходы' })).toBeDefined()
    expect(within(screen.getByRole('table', { name: 'Упражнения на день 4' })).getByText('135 кг')).toBeDefined()
  })
})
