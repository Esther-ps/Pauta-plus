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
  it('ofrece los dos tipos de producto y deja los datos clínicos sin rellenar', () => {
    const form = renderForm(null);

    expect(form).toMatch(/<option[^>]*value="medication"/);
    expect(form).toMatch(/<option[^>]*value="supplement"/);
    expect(form).toMatch(/<option[^>]*value=""[^>]*selected/);
    expect(form).toMatch(/<input[^>]*inputMode="decimal"[^>]*value=""/i);
    expect(form).toMatch(/Unidad de la dosis<\/span><input[^>]*value=""/);
    expect(form).toMatch(/<input[^>]*type="time"[^>]*value=""/);
    expect(form).toMatch(/<input[^>]*type="date"[^>]*value=""/);
    expect(form).toMatch(/<option[^>]*value="indefinite"[^>]*selected/);
  });

  it('recupera los datos de edición de una pauta semanal temporal con un producto inactivo', () => {
    const form = renderForm(weekly);

    expect(form).toMatch(/<option(?=[^>]*value="inactive")(?=[^>]*disabled)(?=[^>]*selected)/);
    expect(form).toMatch(/<input[^>]*value="0.125"/);
    expect(form).toMatch(/<input[^>]*value="unidad de prueba"/);
    expect(form.match(/<input[^>]*type="time"/g)).toHaveLength(2);
    expect(form).toContain('value="08:15"');
    expect(form).toContain('value="19:30"');
    expect(form.match(/<input[^>]*type="checkbox"/g)).toHaveLength(7);
    expect(form.match(/<input[^>]*type="checkbox"[^>]*checked/g)).toHaveLength(2);
    expect(form).toContain('value="2026-03-29"');
    expect(form).toContain('value="2026-10-25"');
  });

  it('muestra una sola fecha para una pauta puntual y expone el error del guardado', () => {
    const error = 'Error de prueba';
    const form = renderForm({ ...weekly, frequency: 'once', weekdays: [], endDate: null }, true, error);

    expect(form.match(/<input[^>]*type="date"/g)).toHaveLength(1);
    expect(form).toMatch(/Fecha de toma<\/span><input/);
    expect(form).not.toContain('type="checkbox"');
    expect(form).not.toContain('value="temporary"');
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
});
