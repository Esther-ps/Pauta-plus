/// <reference lib="dom" />

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { ProductView } from '../../application/products/product-view.js';
import type { ScheduleView } from '../../application/schedules/schedule-view.js';
import { ScheduleForm } from './ScheduleForm.js';

const medication: ProductView = {
  id: 'medication',
  name: 'Medicamento ficticio',
  productType: 'medication',
  presentation: 'Comprimido',
  concentration: null,
  notes: null,
  active: true,
};

const supplement: ProductView = {
  ...medication,
  id: 'supplement',
  name: 'Suplemento ficticio',
  productType: 'supplement',
};

const weekly: ScheduleView = {
  id: 'schedule',
  productId: 'inactive',
  productName: 'Producto de prueba',
  productType: 'medication',
  productActive: false,
  doseAmount: '0.125',
  doseUnit: 'unidad de prueba',
  scheduleKind: 'temporary',
  cyclePattern: null,
  times: ['08:15', '19:30'],
  frequency: 'weekly',
  weekdays: [1, 4],
  startDate: '2026-03-29',
  endDate: '2026-10-25',
  status: 'paused',
};

function renderForm(schedule: ScheduleView | null, saving = false, error: string | null = null) {
  return renderToStaticMarkup(
    <ScheduleForm
      products={[medication, supplement]}
      schedule={schedule}
      saving={saving}
      error={error}
      onSave={() => undefined}
      onCancel={() => undefined}
    />,
  );
}

describe('ScheduleForm', () => {
  it('ofrece los dos tipos de producto, el selector de tipo y deja los datos clínicos sin rellenar', () => {
    const form = renderForm(null);

    expect(form).toMatch(/<option[^>]*value="medication"/);
    expect(form).toMatch(/<option[^>]*value="supplement"/);
    expect(form).toMatch(/<option[^>]*value=""[^>]*selected/);
    expect(form).toMatch(/<option[^>]*value="continuous"[^>]*selected/);
    expect(form).toMatch(/Tipo de pauta/);
    expect(form).toMatch(/<input[^>]*inputMode="decimal"[^>]*value=""/i);
    expect(form).toMatch(/Unidad de la dosis<\/span><input[^>]*value=""/);
    expect(form).toMatch(/<input[^>]*type="time"[^>]*value=""/);
    expect(form).toContain('data-testid="civil-date-field"');
    expect(form).not.toContain('type="date"');
    expect(form).toMatch(/pautas crónicas no llevan fecha de fin/);
  });

  it('recupera los datos de edición de una pauta semanal temporal con un producto inactivo', () => {
    const form = renderForm(weekly);

    expect(form).toMatch(/<option(?=[^>]*value="inactive")(?=[^>]*disabled)(?=[^>]*selected)/);
    expect(form).toMatch(/<option[^>]*value="temporary"[^>]*selected/);
    expect(form).toMatch(/<input[^>]*value="0.125"/);
    expect(form).toMatch(/<input[^>]*value="unidad de prueba"/);
    expect(form.match(/<input[^>]*type="time"/g)).toHaveLength(2);
    expect(form).toContain('value="08:15"');
    expect(form).toContain('value="19:30"');
    expect(form.match(/<input[^>]*type="checkbox"/g)).toHaveLength(7);
    expect(form.match(/<input[^>]*type="checkbox"[^>]*checked/g)).toHaveLength(2);
    expect(form).toContain('value="29/03/26"');
    expect(form).toContain('value="25/10/26"');
  });

  it('muestra campos acotados para dosis única y para a demanda', () => {
    const once = renderForm({
      ...weekly,
      frequency: 'once',
      scheduleKind: 'single_dose',
      weekdays: [],
      endDate: null,
      times: ['08:15'],
    });
    expect(once.match(/data-testid="civil-date-field"/g)).toHaveLength(1);
    expect(once).toMatch(/Fecha de toma<\/span><div class="relative" data-testid="civil-date-field"/);
    expect(once).not.toContain('Fecha de finalización');
    expect(once.match(/<input[^>]*type="time"/g)).toHaveLength(1);

    const asNeeded = renderForm({
      ...weekly,
      scheduleKind: 'as_needed',
      times: [],
      frequency: 'daily',
      endDate: null,
    });
    expect(asNeeded).toMatch(/value="as_needed"[^>]*selected/);
    expect(asNeeded).toMatch(/registran manualmente/);
    expect(asNeeded).not.toContain('type="time"');
  });

  it('expone ciclo y error del guardado', () => {
    const error = 'Error de prueba';
    const form = renderForm(
      {
        ...weekly,
        scheduleKind: 'cyclic',
        cyclePattern: { type: 'on_off', onDays: 3, offDays: 2 },
        endDate: null,
      },
      true,
      error,
    );

    expect(form).toMatch(/Días de toma/);
    expect(form).toContain('value="3"');
    expect(form).toContain('value="2"');
    expect(form).toMatch(/<fieldset[^>]*disabled/);
    expect(form).toMatch(/<button[^>]*type="submit"[^>]*aria-busy="true"/);
    expect(form).toMatch(/role="alert"[^>]*>Error de prueba/);
  });

  it('permite quitar cualquier horario cuando hay más de uno, incluido el primero', () => {
    const form = renderForm(weekly);

    expect(form.match(/Quitar hora/g)?.length).toBe(2);
    expect(form).toContain('Quitar hora 1');
    expect(form).toContain('Quitar hora 2');
  });

  it('deshabilita Guardar si falta la fecha de inicio en una pauta nueva', () => {
    const form = renderForm(null);
    expect(form).toMatch(/<button[^>]*type="submit"[^>]*disabled[^>]*>[\s\S]*Guardar/);
  });

  it('mantiene Guardar habilitado en edición con fechas válidas', () => {
    const form = renderForm(weekly);
    expect(form).toContain('>Guardar<');
    expect(form).not.toMatch(/<button[^>]*type="submit"[^>]*disabled[^>]*>[\s\S]*Guardar/);
  });
});