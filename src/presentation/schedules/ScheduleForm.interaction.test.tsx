/**
 * @vitest-environment happy-dom
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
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

const weekly: ScheduleView = {
  id: 'schedule',
  productId: 'medication',
  productName: 'Producto de prueba',
  productType: 'medication',
  productActive: true,
  doseAmount: '1',
  doseUnit: 'comp',
  scheduleKind: 'temporary',
  cyclePattern: null,
  times: ['08:00'],
  frequency: 'daily',
  weekdays: [],
  startDate: '2026-12-19',
  endDate: '2026-12-25',
  status: 'active',
};

describe('ScheduleForm interaction', () => {
  it('mantiene el error en fecha de inicio y no guarda con 31/02/26', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();

    render(
      <ScheduleForm
        products={[medication]}
        schedule={weekly}
        saving={false}
        error={null}
        onSave={onSave}
        onCancel={() => undefined}
      />,
    );

    const inputs = screen.getAllByTestId('civil-date-input');
    const startInput = inputs[0];
    await user.clear(startInput);
    await user.type(startInput, '310226');
    await user.tab();

    expect((startInput as HTMLInputElement).value).toBe('31/02/26');
    expect(screen.getByRole('alert')).toBeTruthy();

    const saveButton = screen.getByRole('button', { name: 'Guardar' });
    expect((saveButton as HTMLButtonElement).disabled).toBe(true);
    await user.click(saveButton);
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeTruthy();
  });
});