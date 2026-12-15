export const lifts = [
  { id: 'squat', name: 'Присед', example: '120' },
  { id: 'bench', name: 'Жим лёжа', example: '80' },
  { id: 'deadlift', name: 'Становая тяга', example: '150' },
] as const

export type Lift = (typeof lifts)[number]['id']
export type Maximums = Record<Lift, number>
type Level = 'Начальный' | 'Средний' | 'Продвинутый'
type Work = { sets: number; reps: number; percent: number; plus?: true }
type Exercise = Work & { lift: Lift }
type Week = { phase: string; deload?: true; days: Exercise[][] }

export type Program = {
  id: string
  name: string
  level: Level
  description: string
  coach: string
  source: string
  note: string
  weeks: Week[]
}

const work = (sets: number, reps: number, percent: number, plus?: true): Work => ({ sets, reps, percent, plus })
const session = (lift: Lift, ...workSets: Work[]): Exercise[] => workSets.map((item) => ({ lift, ...item }))
const threeLiftWeek = (phase: string, workSets: Work[], deload?: true): Week => ({
  phase, deload,
  days: lifts.map(({ id }) => session(id, ...workSets)),
})

const strongliftsWeeks = [50, 52.5, 55, 57.5].map((percent, week): Week => ({
  phase: 'Силовая база',
  days: Array.from({ length: 3 }, (_, day) => [
    ...session('squat', work(5, 5, percent)),
    ...((week + day) % 2 === 0 ? session('bench', work(5, 5, percent)) : session('deadlift', work(1, 5, percent))),
  ]),
}))

const wendlerWork = (reps: number, trainingPercent: number, plus?: true) => work(1, reps, trainingPercent * 9 / 10, plus)

const wendlerWeeks = [
  threeLiftWeek('Неделя пятёрок', [wendlerWork(5, 65), wendlerWork(5, 75), wendlerWork(5, 85, true)]),
  threeLiftWeek('Неделя троек', [wendlerWork(3, 70), wendlerWork(3, 80), wendlerWork(3, 90, true)]),
  threeLiftWeek('Неделя 5/3/1', [wendlerWork(5, 75), wendlerWork(3, 85), wendlerWork(1, 95, true)]),
  threeLiftWeek('Разгрузка', [wendlerWork(5, 40), wendlerWork(5, 50), wendlerWork(5, 60)], true),
]

const juggernautWeeks = [
  threeLiftWeek('Накопление объёма', [work(4, 10, 54), work(1, 10, 54, true)]),
  threeLiftWeek('Интенсификация', [work(1, 5, 49.5), work(1, 5, 56.25), work(3, 10, 60.75)]),
  threeLiftWeek('Реализация', [work(1, 10, 67.5, true)]),
  threeLiftWeek('Разгрузка', [work(3, 5, 45)], true),
]

const phases = [
  { name: 'Набор объёма', weeks: [work(4, 6, 60), work(4, 6, 62.5), work(4, 6, 65), work(2, 5, 55), work(4, 5, 67.5), work(4, 5, 70), work(4, 5, 72.5), work(2, 4, 57.5)] },
  { name: 'Развитие силы', weeks: [work(4, 4, 72.5), work(4, 4, 75), work(4, 3, 80), work(2, 3, 62.5), work(4, 3, 77.5), work(4, 3, 80), work(3, 3, 82.5), work(2, 3, 65)] },
  { name: 'Подводка к пику', weeks: [work(3, 3, 80), work(3, 2, 85), work(3, 2, 87.5), work(2, 2, 67.5), work(3, 1, 87.5), work(2, 1, 90), work(1, 1, 92.5), work(1, 1, 90)] },
]

const engelbrechtWeeks = phases.flatMap(({ name, weeks }, phaseIndex) => weeks.map((main, index): Week => {
  const deload = index === 3 || (phaseIndex < 2 && index === 7)
  if (phaseIndex === 2 && index === 7) {
    return {
      phase: 'Контрольные одиночные подходы',
      days: [
        [...session('squat', work(2, 2, 55)), ...session('bench', work(2, 2, 55))],
        session('deadlift', work(2, 2, 55)),
        session('bench', work(2, 2, 50)),
        [...session('squat', main), ...session('bench', main), ...session('deadlift', main)],
      ],
    }
  }
  const secondary = work(Math.min(3, main.sets), Math.max(2, main.reps), main.percent - 12.5)
  return {
    phase: name,
    deload: deload ? true : undefined,
    days: [
      [...session('squat', main), ...session('bench', secondary)],
      session('deadlift', main),
      [...session('bench', main), ...session('squat', secondary)],
      [...session('deadlift', secondary), ...session('bench', secondary)],
    ],
  }
}))

export const programs: Program[] = [
  {
    id: 'base', name: 'Stronglifts 5×5', level: 'Начальный', coach: 'Мехди · Stronglifts',
    source: 'https://stronglifts.com/stronglifts-5x5/',
    description: 'Присед на каждой тренировке, жим и становая тяга чередуются.',
    note: 'Адаптация на четыре недели: показаны только соревновательные движения. Вместо прибавок после каждой успешной тренировки веса растут по неделям. Если не выполнили все повторения с хорошей техникой, не повышайте вес.',
    weeks: strongliftsWeeks,
  },
  {
    id: 'progress', name: '5/3/1', level: 'Средний', coach: 'Джим Вендлер',
    source: 'https://t-nation.com/t/5-3-1-how-to-build-pure-strength/281694',
    description: 'Три недели с ростом интенсивности и одна неделя разгрузки.',
    note: 'Адаптация для трёх соревновательных движений: без жима стоя и вспомогательных упражнений. Тренировочный максимум — 90% от вашего 1ПМ. В таблице проценты уже пересчитаны от 1ПМ.',
    weeks: wendlerWeeks,
  },
  {
    id: 'juggernaut', name: 'Juggernaut: волна десяток', level: 'Средний', coach: 'Чад Уэсли Смит',
    source: 'https://cdn.jtsstrength.com/wp-content/uploads/2018/12/15083411/Jiu-Jitsu-Physical-Prep-Manual.pdf#page=27',
    description: 'Блок на объём: подходы по десять повторений, затем разгрузка.',
    note: 'Это адаптация первой волны, а не весь метод Juggernaut. Для расчёта взято 90% от 1ПМ за тренировочный максимум. В таблице проценты показаны от 1ПМ.',
    weeks: juggernautWeeks,
  },
  {
    id: 'peak', name: '24 недели: от объёма к пику', level: 'Продвинутый', coach: 'По мотивам Колтона Энгельбрехта',
    source: 'https://thelimitbreaker.zerow.com.au/products/limit-breaker-program',
    description: 'Четыре тренировки в неделю: набор объёма, развитие силы и подводка к пику.',
    note: 'Не личный план Энгельбрехта и не копия его 15-недельной программы Limit Breaker. Из открытого описания взята последовательность фаз; расписание, подходы и проценты — адаптация «Стали». Финальная неделя не требует проверки нового 1ПМ.',
    weeks: engelbrechtWeeks,
  },
]

const formatNumber = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })

export function formatKg(value: number) {
  return formatNumber.format(value)
}

export function parseMaximum(value: string) {
  const cleaned = value.trim().replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null
  const number = Number(cleaned)
  return number > 0 && number <= 1000 ? number : null
}

export function getSessions(program: Program, weekIndex: number, maximums: Maximums, step: number) {
  return program.weeks[weekIndex].days.map((day) => day.map((exercise) => {
    const exact = maximums[exercise.lift] * exercise.percent / 100
    const weight = Math.floor(exact / step + 1e-9) * step
    return { ...exercise, weight }
  }))
}
