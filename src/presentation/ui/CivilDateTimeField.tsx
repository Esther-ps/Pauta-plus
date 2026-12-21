import { useEffect, useId, useState } from 'react';
import { formatInstant, parseDisplayCivilDateTime } from '../../shared/format-civil-date.js';

export type CivilDateTimeFieldProps = {
  value: string;
  onChange: (displayValue: string) => void;
  id?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  'aria-label'?: string;
};

export function CivilDateTimeField({
  value,
  onChange,
  id,
  required,
  disabled,
  className,
  inputClassName,
  'aria-label': ariaLabel,
}: CivilDateTimeFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(value);
    }
  }, [value, focused]);

  function commitDraft(raw: string) {
    if (!raw.trim()) {
      onChange('');
      setDraft('');
      return;
    }
    const iso = parseDisplayCivilDateTime(raw);
    if (!iso) {
      setDraft(value);
      return;
    }
    const normalized = formatInstant(iso);
    onChange(normalized);
    setDraft(normalized);
  }

  return (
    <div className={className} data-testid="civil-datetime-field">
      <input
        id={inputId}
        data-testid="civil-datetime-input"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        className={inputClassName ?? 'pauta-input min-h-12 w-full'}
        placeholder="DD/MM/AA, HH:mm"
        required={required}
        disabled={disabled}
        aria-label={ariaLabel}
        value={focused ? draft : value}
        onFocus={() => {
          setFocused(true);
          setDraft(value);
        }}
        onBlur={() => {
          setFocused(false);
          commitDraft(draft);
        }}
        onChange={(event) => setDraft(event.target.value)}
      />
    </div>
  );
}