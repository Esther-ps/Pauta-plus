/**
 * @vitest-environment happy-dom
 */

import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IntakesScreen } from './IntakesScreen.js';

afterEach(() => {
  cleanup();
});

describe('IntakesScreen history filters', () => {
  it('bloquea filtrar y exportar PDF con Desde inválido y conserva el error', async () => {
    const user = userEvent.setup();
    const onFindHistory = vi.fn(async () => ({ ok: true as const, value: [] }));
    const onBuildMedicationReport = vi.fn();

    render(
      <IntakesScreen
        panel="history"
        onFindDaily={vi.fn(async () => ({ ok: true as const, value: [] }))}
        onFindHistory={onFindHistory}
        onFindSummary={vi.fn(async () => ({
          ok: true as const,
          value: {
            fromDate: '2026-12-21',
            throughDate: '2026-12-21',
            taken: 0,
            skipped: 0,
            pending: 0,
            unrecorded: 0,
            evaluable: 0,
            completionPercent: null,
          },
        }))}
        onRecord={vi.fn()}
        onCorrect={vi.fn()}
        onFindProducts={vi.fn(async () => ({ ok: true as const, value: [] }))}
        onBuildMedicationReport={onBuildMedicationReport}
      />,
    );

    const [fromInput] = screen.getAllByTestId('civil-date-input');
    await user.clear(fromInput);
    await user.type(fromInput, '310226');
    await user.tab();

    expect((fromInput as HTMLInputElement).value).toBe('31/02/26');
    expect(screen.getByRole('alert')).toBeTruthy();

    const filterButton = screen.getByRole('button', { name: 'Filtrar historial' });
    const exportButton = screen.getByRole('button', { name: 'Exportar informe PDF' });
    expect((filterButton as HTMLButtonElement).disabled).toBe(true);
    expect((exportButton as HTMLButtonElement).disabled).toBe(true);

    await user.click(filterButton);
    await user.click(exportButton);

    expect(onFindHistory).not.toHaveBeenCalled();
    expect(onBuildMedicationReport).not.toHaveBeenCalled();
  });
});