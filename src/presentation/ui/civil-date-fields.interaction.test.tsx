/**
 * @vitest-environment happy-dom
 */

import { createRef } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CivilDateField, type CivilDateFieldHandle } from './CivilDateField.js';
import { CivilDateTimeField, type CivilDateTimeFieldHandle } from './CivilDateTimeField.js';

afterEach(() => {
  cleanup();
});

describe('CivilDateField interaction', () => {
  it('conserva 31/02/26, el error y bloquea commit tras blur e intento de guardar', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onValidityChange = vi.fn();
    const fieldRef = createRef<CivilDateFieldHandle>();

    render(
      <CivilDateField
        ref={fieldRef}
        value="2026-12-19"
        onChange={onChange}
        onValidityChange={onValidityChange}
        required
        aria-label="Fecha de prueba"
      />,
    );

    const input = screen.getByTestId('civil-date-input');
    await user.clear(input);
    await user.type(input, '310226');
    await user.tab();

    expect((input as HTMLInputElement).value).toBe('31/02/26');
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
    expect(fieldRef.current?.commit()).toBeNull();
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(onValidityChange).toHaveBeenCalledWith(false);
  });
});

describe('CivilDateTimeField interaction', () => {
  it('conserva fecha inválida, el error y bloquea commit tras blur', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onValidityChange = vi.fn();
    const fieldRef = createRef<CivilDateTimeFieldHandle>();
    const now = new Date(2026, 11, 31, 23, 59, 0, 0);

    const view = render(
      <CivilDateTimeField
        ref={fieldRef}
        value="19/12/26, 14:30"
        maxNow={now}
        onChange={onChange}
        onValidityChange={onValidityChange}
        required
        aria-label="Fecha y hora de prueba"
      />,
    );

    const input = screen.getByTestId('civil-datetime-input');
    await user.clear(input);
    await user.type(input, '3102261030');
    await user.tab();

    expect((input as HTMLInputElement).value).toBe('31/02/26, 10:30');
    expect(within(view.container).getByRole('alert').textContent).toMatch(/DD\/MM\/AA/);
    expect(onChange).not.toHaveBeenCalled();
    expect(fieldRef.current?.commit()).toBeNull();
    expect(within(view.container).getByRole('alert')).toBeTruthy();
    expect(onValidityChange).toHaveBeenCalledWith(false);
  });
});