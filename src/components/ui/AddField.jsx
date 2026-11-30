import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';

// A text field that adds what's typed to a list: Enter, the + button, or
// leaving the field with text in it all hand the value to `onAdd` and clear
// the field. No suggestions, so nobody is steered toward a preset answer.
export default function AddField({
  id, label, hideLabel = false, exclude = [], onAdd, placeholder, disabled = false, validityMessage = '',
}) {
  const autoId = useId();
  const inputId = id || autoId;
  const [text, setText] = useState('');
  const inputRef = useRef(null);

  // Required-ness lives with the parent (it knows the whole list), so it passes
  // a message and the browser shows it when the form is submitted empty.
  useLayoutEffect(() => {
    inputRef.current?.setCustomValidity(validityMessage);
  }, [validityMessage]);

  const add = () => {
    const v = text.trim().replace(/\s+/g, ' ');
    if (v && !exclude.some((x) => x.toLowerCase() === v.toLowerCase())) onAdd(v);
    setText('');
  };

  return (
    <div>
      <label htmlFor={inputId} className={hideLabel ? 'sr-only' : 'mb-1.5 block text-sm text-ink-muted'}>{label}</label>
      <div className="relative">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          autoComplete="off"
          enterKeyHint="done"
          maxLength={60}
          className="input pr-12"
          value={text}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => { if (text.trim()) add(); }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
        />
        <button
          type="button"
          aria-label={`Add to ${label}`}
          disabled={disabled || !text.trim()}
          // Keep focus in the field so its blur doesn't add the text a second time.
          onMouseDown={(e) => e.preventDefault()}
          onClick={add}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-muted hover:text-ink disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
