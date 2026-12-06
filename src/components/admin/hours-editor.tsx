'use client'

import { Plus, Trash2 } from 'lucide-react'
import { DAYS, type SiteSettingsData, type Week } from '@/core/settings'

type Hours = SiteSettingsData['hours']

function WeekEditor({ week, onChange }: { week: Week; onChange: (week: Week) => void }) {
  const setDay = (index: number, slots: Week[number]) =>
    onChange(week.map((day, other) => (other === index ? slots : day)))
  return (
    <div className="week">
      {DAYS.map((name, index) => {
        const slots = week[index] ?? []
        return (
          <div className="day" key={name}>
            <strong>{name}</strong>
            <div className="slots">
              {slots.length === 0 && <span className="closed">Fermé</span>}
              {slots.map((slot, position) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: les créneaux n'ont pas d'identifiant
                <span className="slot" key={position}>
                  <input
                    type="time"
                    aria-label={`${name}, début`}
                    value={slot.from}
                    onChange={(e) =>
                      setDay(
                        index,
                        slots.map((s, i) => (i === position ? { ...s, from: e.target.value } : s)),
                      )
                    }
                  />
                  à
                  <input
                    type="time"
                    aria-label={`${name}, fin`}
                    value={slot.to}
                    onChange={(e) =>
                      setDay(
                        index,
                        slots.map((s, i) => (i === position ? { ...s, to: e.target.value } : s)),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="icon"
                    aria-label={`Retirer ce créneau du ${name}`}
                    onClick={() =>
                      setDay(
                        index,
                        slots.filter((_, i) => i !== position),
                      )
                    }
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
            {slots.length < 3 && (
              <button
                type="button"
                aria-label={`Ajouter un créneau le ${name}`}
                onClick={() =>
                  setDay(index, [
                    ...slots,
                    slots.length === 0
                      ? { from: '09:00', to: '12:00' }
                      : { from: '14:00', to: '18:00' },
                  ])
                }
              >
                <Plus size={16} aria-hidden="true" /> Créneau
              </button>
            )}
          </div>
        )
      })}
      <button
        type="button"
        onClick={() =>
          onChange(
            week.map((day, index) =>
              index > 0 && index < 5 ? structuredClone(week[0] ?? []) : day,
            ),
          )
        }
      >
        Copier le lundi sur toute la semaine (du mardi au vendredi)
      </button>
    </div>
  )
}

export function HoursEditor({
  hours,
  onChange,
}: {
  hours: Hours
  onChange: (hours: Hours) => void
}) {
  const setPeriod = (index: number, patch: Partial<Hours['periods'][number]>) =>
    onChange({
      ...hours,
      periods: hours.periods.map((p, i) => (i === index ? { ...p, ...patch } : p)),
    })
  return (
    <div className="stack">
      <WeekEditor week={hours.week} onChange={(week) => onChange({ ...hours, week })} />
      <label className="field">
        Précision
        <input
          value={hours.note}
          placeholder="Sur rendez-vous le samedi"
          onChange={(e) => onChange({ ...hours, note: e.target.value })}
        />
      </label>
      <h3>Périodes particulières</h3>
      <p className="help">
        Horaires d'été, congés… Elles remplacent la semaine habituelle aux dates choisies, puis
        s'effacent seules.
      </p>
      {hours.periods.map((period, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: les périodes n'ont pas d'identifiant
        <fieldset className="group" key={index}>
          <legend>{period.label || 'Nouvelle période'}</legend>
          <div className="row">
            <label className="field">
              Nom
              <input
                value={period.label}
                onChange={(e) => setPeriod(index, { label: e.target.value })}
              />
            </label>
            <label className="field">
              Du
              <input
                type="date"
                value={period.from}
                onChange={(e) => setPeriod(index, { from: e.target.value })}
              />
            </label>
            <label className="field">
              Au
              <input
                type="date"
                value={period.to}
                onChange={(e) => setPeriod(index, { to: e.target.value })}
              />
            </label>
          </div>
          <label className="toggle">
            <input
              type="checkbox"
              checked={period.closed}
              onChange={(e) => setPeriod(index, { closed: e.target.checked })}
            />
            Fermé pendant toute la période
          </label>
          {!period.closed && (
            <WeekEditor week={period.week} onChange={(week) => setPeriod(index, { week })} />
          )}
          <button
            type="button"
            onClick={() =>
              onChange({ ...hours, periods: hours.periods.filter((_, i) => i !== index) })
            }
          >
            Supprimer cette période
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() =>
          onChange({
            ...hours,
            periods: [
              ...hours.periods,
              { label: '', from: '', to: '', closed: false, week: structuredClone(hours.week) },
            ],
          })
        }
      >
        <Plus size={16} aria-hidden="true" /> Ajouter une période
      </button>
    </div>
  )
}
