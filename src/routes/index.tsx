import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Icon } from '../components/Icon'
import { formatKg, getSessions, lifts, parseMaximum, programs } from '../lib/programs'
import type { Lift, Maximums, Program } from '../lib/programs'

export const Route = createFileRoute('/')({
  component: Home,
})

const levels = ['all', ...new Set(programs.map(({ level }) => level))] as const

function Home() {
  const [view, setView] = useState<'programs' | 'plan'>('programs')
  const [filter, setFilter] = useState<Program['level'] | 'all'>('all')
  const [selected, setSelected] = useState(programs[0])
  const [values, setValues] = useState<Record<Lift, string>>({ squat: '', bench: '', deadlift: '' })
  const [errors, setErrors] = useState<Lift[]>([])
  const [step, setStep] = useState(2.5)
  const [plan, setPlan] = useState<{ program: Program; maximums: Maximums; step: number } | null>(null)
  const [week, setWeek] = useState(0)
  const activeWeek = plan?.program.weeks[week]
  const sessions = plan && activeWeek ? getSessions(plan.program, week, plan.maximums, plan.step) : []
  const [destination, setDestination] = useState<'top' | 'calculator' | null>(null)
  const top = useRef<HTMLHeadingElement>(null)
  const calculator = useRef<HTMLElement>(null)
  const inputs = useRef<Partial<Record<Lift, HTMLInputElement | null>>>({})

  useEffect(() => {
    if (!destination) return
    const target = destination === 'calculator' ? calculator.current : top.current
    target?.focus({ preventScroll: true })
    if (destination === 'top') window.scrollTo({ top: 0, behavior: 'instant' })
    else target?.scrollIntoView({ block: 'start' })
    setDestination(null)
  }, [destination, view])

  function openCalculator(program?: Program) {
    if (program) setSelected(program)
    setView('programs')
    setDestination('calculator')
  }

  function navigate(next: 'programs' | 'plan') {
    setView(next)
    setDestination('top')
  }

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const maximums = {
      squat: parseMaximum(values.squat),
      bench: parseMaximum(values.bench),
      deadlift: parseMaximum(values.deadlift),
    }
    const invalid = lifts.filter(({ id }) => maximums[id] === null).map(({ id }) => id)
    setErrors(invalid)
    if (maximums.squat === null || maximums.bench === null || maximums.deadlift === null) {
      inputs.current[invalid[0]]?.focus()
      return
    }
    setPlan({ program: selected, maximums: { squat: maximums.squat, bench: maximums.bench, deadlift: maximums.deadlift }, step })
    setWeek(0)
    navigate('plan')
  }

  return (
    <div className="site">
      <header className="site-header">
        <div className="shell header-inner">
          <button type="button" className="brand" onClick={() => navigate('programs')} aria-label="Сталь — к программам">
            <span className="brand-mark"><Icon name="bar" size={22} /></span>
            <span>СТАЛЬ<span className="brand-dot">.</span></span>
          </button>
          <nav aria-label="Разделы приложения">
            <button type="button" aria-current={view === 'programs' ? 'page' : undefined} onClick={() => navigate('programs')}><Icon name="grid" size={16} /> Программы</button>
            <button type="button" aria-current={view === 'plan' ? 'page' : undefined} onClick={() => navigate('plan')}><Icon name="plan" size={17} /> Мой план</button>
          </nav>
          <button type="button" className="header-action" aria-label="Рассчитать веса" onClick={() => openCalculator()}><Icon name="calc" size={16} /><span>Рассчитать веса</span></button>
        </div>
      </header>

      <main className="shell main-content">
        {view === 'programs' ? <>
          <section className="hero" aria-labelledby="hero-title">
            <img className="hero-image" src="/.netlify/images?url=/img/iron-hero.jpg&w=1500&fm=webp&q=82" alt="" fetchPriority="high" onError={(event) => {
              if (event.currentTarget.getAttribute('src') !== '/img/iron-hero.jpg') event.currentTarget.src = '/img/iron-hero.jpg'
            }} />
            <div className="hero-content">
              <div className="eyebrow hero-kicker"><span /> ТРЕНИРОВОЧНЫЙ ЦЕНТР</div>
              <h1 id="hero-title" ref={top} tabIndex={-1}>Программы<br />по пауэрлифтингу<span>.</span></h1>
              <p>Выберите программу по своему уровню, а мы рассчитаем рабочие веса для каждого подхода.</p>
            </div>
            <div className="hero-index" aria-hidden="true">ПРИСЕД <i /> ЖИМ <i /> ТЯГА</div>
          </section>

          <section className="catalog" aria-labelledby="catalog-title">
            <div className="section-top">
              <div>
                <div className="eyebrow section-index">01 / КАТАЛОГ</div>
                <h2 id="catalog-title">Выберите программу</h2>
              </div>
              <div className="filters" role="group" aria-label="Уровень программы">
                {levels.map((level) => (
                  <button key={level} type="button" aria-pressed={filter === level} onClick={() => setFilter(level)}>{level === 'all' ? 'Все уровни' : level}</button>
                ))}
              </div>
            </div>
            <div className="program-grid">
              {programs.filter((program) => filter === 'all' || program.level === filter).map((program) => {
                const index = programs.indexOf(program)
                const picked = selected.id === program.id
                return <article className={`program-card ${program.id}`} key={program.id}>
                  <div className="card-top"><span className="program-icon"><Icon name={(['layers', 'trend', 'bar', 'peak'] as const)[index]} size={24} /></span><span className="level">{program.level}</span></div>
                  <h3>{program.name}</h3>
                  <a className="program-source" href={program.source}>{program.coach} <Icon name="arrow" size={14} /></a>
                  <p>{program.description}</p>
                  <div className="program-meta">
                    <span><Icon name="calendar" size={16} /> {program.weeks.length} недели</span>
                    <span><Icon name="clock" size={16} /> {program.weeks[0].days.length} дня в неделю</span>
                  </div>
                  <button type="button" className={picked ? 'card-button picked' : 'card-button'} onClick={() => openCalculator(program)} aria-label={`Выбрать программу «${program.name}»`}>Выбрать программу <Icon name="arrow" size={17} /></button>
                </article>
              })}
            </div>
          </section>

          <section className="calculator" ref={calculator} tabIndex={-1} aria-labelledby="calculator-title">
            <div className="calculator-heading">
              <span className="calc-mark"><Icon name="calc" size={23} /></span>
              <div><div className="eyebrow section-index">02 / КАЛЬКУЛЯТОР 1ПМ</div><h2 id="calculator-title">Ваши разовые максимумы</h2></div>
            </div>
            <p className="calc-description">Укажите максимальный вес, который вы уже поднимали на одно повторение в каждом упражнении.</p>
            <form onSubmit={calculate} noValidate>
              <div className="form-grid">
                {lifts.map(({ id, name, example }) => {
                  const invalid = errors.includes(id)
                  return <div key={id} className="lift-field">
                    <label htmlFor={id}>{name}</label>
                    <div className="field-shell"><input id={id} ref={(input) => { inputs.current[id] = input }} inputMode="decimal" placeholder={`Например, ${example}`} maxLength={7} value={values[id]} aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined} onChange={(event) => {
                      setValues({ ...values, [id]: event.target.value })
                      if (invalid) setErrors(errors.filter((lift) => lift !== id))
                    }} /><span>кг</span></div>
                    {invalid && <small role="alert" id={`${id}-error`}>Введите вес больше 0 и не более 1000 кг (до двух знаков после запятой).</small>}
                  </div>
                })}
              </div>
              <div className="form-options">
                <label>Программа<select value={selected.id} onChange={(event) => setSelected(programs.find((program) => program.id === event.target.value) ?? programs[0])}>{programs.map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}</select></label>
                <label>Шаг веса штанги<select value={step} onChange={(event) => setStep(Number(event.target.value))}>{[0.5, 1, 2.5, 5].map((increment) => <option key={increment} value={increment}>{formatKg(increment)} кг</option>)}</select></label>
                <button className="primary-button" type="submit">Рассчитать план <Icon name="arrow" size={18} /></button>
              </div>
              <p className="form-tip"><Icon name="info" size={17} /> Рабочий вес округляется вниз до выбранного шага. Вес указан вместе с грифом.</p>
            </form>
          </section>
        </> : <section className="plan-page" aria-labelledby="plan-title">
          <div className="eyebrow section-index">ТРЕНИРОВКИ / МОЙ ПЛАН</div>
          <h1 ref={top} tabIndex={-1} id="plan-title">{plan ? plan.program.name : 'Мой план'}</h1>
          {plan && activeWeek ? <>
            <p className="plan-intro">{plan.program.weeks.length} недели · {activeWeek.days.length} дня в неделю · {plan.program.level} уровень</p>
            <a className="program-source" href={plan.program.source}>{plan.program.coach} <Icon name="arrow" size={14} /></a>
            <p className="plan-intro">{plan.program.note}</p>
            <div className="plan-max">
              {lifts.map(({ id, name }) => <div key={id}><span>{name} · 1ПМ</span><strong>{formatKg(plan.maximums[id])} <small>кг</small></strong></div>)}
              <button className="header-action" type="button" onClick={() => { setValues({ squat: String(plan.maximums.squat), bench: String(plan.maximums.bench), deadlift: String(plan.maximums.deadlift) }); setStep(plan.step); setErrors([]); openCalculator(plan.program) }}>Изменить расчёт <Icon name="arrow" size={16} /></button>
            </div>
            {plan.program.weeks.length > 8 ? <label className="week-picker">Неделя тренировок
              <select value={week} onChange={(event) => setWeek(Number(event.target.value))}>
                {plan.program.weeks.map(({ phase, deload }, index) => <option key={index} value={index}>{index + 1} · {phase}{deload ? ' (разгрузка)' : ''}</option>)}
              </select>
            </label> : <div className="week-nav" role="group" aria-label="Неделя тренировок">
              {plan.program.weeks.map((_, index) => <button key={index} type="button" aria-pressed={week === index} onClick={() => setWeek(index)}>{index + 1}</button>)}
            </div>}
            <h2>Неделя {week + 1} · {activeWeek.phase}{activeWeek.deload && activeWeek.phase !== 'Разгрузка' ? ' · разгрузка' : ''}</h2>
            <div className="session-grid">
              {sessions.map((session, index) => <article key={index} className="session">
                <h3><Icon name="calendar" size={19} /> День {index + 1}</h3>
                <table aria-label={`Упражнения на день ${index + 1}`}><thead><tr><th scope="col">Упражнение</th><th scope="col">Подх. × повт.</th><th scope="col">% 1ПМ</th><th scope="col">Вес</th></tr></thead>
                  <tbody>{session.map(({ lift, sets, reps, plus, percent, weight }) => <tr key={`${lift}-${percent}-${reps}-${sets}-${plus}`}><th scope="row">{lifts.find(({ id }) => id === lift)?.name}</th><td>{sets} × {reps}{plus ? '+' : ''}</td><td>{formatKg(percent)}%</td><td className="weight">{weight > 0 ? `${formatKg(weight)} кг` : '—'}</td></tr>)}</tbody>
                </table>
              </article>)}
            </div>
            {sessions.some((session) => session.some(({ plus }) => plus)) && <p className="form-tip"><Icon name="info" size={17} /> «+» — можно сделать больше указанного числа повторений, если сохраняется техника. Не доводите подход до отказа.</p>}
            <p className="form-tip"><Icon name="info" size={17} /> Разомнитесь перед указанными подходами. Вес включает гриф и округлён вниз с шагом {formatKg(plan.step)} кг. Прочерк означает, что вес меньше шага. Если вес меньше веса грифа, используйте более лёгкий гриф, а не округляйте нагрузку вверх.</p>
          </> : <div className="empty-plan"><span className="calc-mark"><Icon name="plan" size={25} /></span><h2>План ещё не рассчитан</h2><p>Выберите цикл и введите разовые максимумы. Здесь появится расписание тренировок с рабочими весами.</p><button className="primary-button" type="button" onClick={() => navigate('programs')}>Перейти к программам <Icon name="arrow" size={18} /></button></div>}
        </section>}
      </main>
      <footer className="site-footer"><div className="shell"><span className="footer-brand">СТАЛЬ<span>.</span></span><span>ПРИСЕД / ЖИМ / ТЯГА</span></div></footer>
    </div>
  )
}
