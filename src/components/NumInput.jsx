import React, { useEffect, useState } from 'react';

/**
 * Controlled-friendly numeric input that lets users freely clear/backspace
 * all digits (including the first digit) while typing, and clamps only on blur.
 */
export default function NumInput({
  value,
  onChange,
  min = 0,
  max = 999999,
  step = 1,
  className = '',
  title,
  placeholder,
}) {
  const [text, setText] = useState(value !== undefined && value !== null ? String(value) : '');
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(value !== undefined && value !== null ? String(value) : '');
    }
  }, [value, focused]);

  const handleChange = (e) => {
    const raw = e.target.value;
    setText(raw);
    if (raw === '' || raw === '-' || raw === '.') return;
    const num = Number(raw);
    if (!Number.isNaN(num)) {
      onChange?.(num);
    }
  };

  const handleBlur = () => {
    setFocused(false);
    if (text.trim() === '' || Number.isNaN(Number(text))) {
      const fallback = min ?? 0;
      setText(String(fallback));
      onChange?.(fallback);
      return;
    }
    const clamped = Math.max(min, Math.min(max, Number(text)));
    setText(String(clamped));
    onChange?.(clamped);
  };

  return (
    <input
      type="number"
      step={step}
      min={min}
      max={max}
      value={text}
      title={title}
      placeholder={placeholder}
      onFocus={() => setFocused(true)}
      onChange={handleChange}
      onBlur={handleBlur}
      className={className}
    />
  );
}
