import { useId } from 'react';

// How Chaps and the alumni office stay in touch with someone, in three short
// groups: one way to reach you, your preferences, and a private
// mailing address. LinkedIn is one of the reach options, so it is asked once.
const METHODS = [
  { key: 'Email', label: 'Email', field: 'Email address', type: 'email', inputMode: 'email', placeholder: 'you@example.com' },
  { key: 'LinkedIn', label: 'LinkedIn', field: 'LinkedIn profile', type: 'text', inputMode: 'url', placeholder: 'linkedin.com/in/username' },
  { key: 'Instagram', label: 'Instagram', field: 'Instagram handle', type: 'text', placeholder: '@username' },
  { key: 'Phone', label: 'Phone or text', field: 'Phone number', type: 'tel', inputMode: 'tel', placeholder: '(512) 555-0123' },
  { key: 'Other', label: 'Other', field: 'Username or link', type: 'text', placeholder: 'e.g. @username' },
];

export default function StayingInTouch({ value = {}, onChange, accountEmail = '' }) {
  const uid = useId();
  const method = METHODS.find((m) => m.key === value.contactPlatform);
  const set = (patch) => onChange(patch);
  const pick = (key) => set(
    value.contactPlatform === key
      ? { contactPlatform: '', contactInfo: '', otherContactPlatform: '' }
      // Email starts as the address they signed up with; they can change it.
      : { contactPlatform: key, contactInfo: key === 'Email' ? accountEmail : '', otherContactPlatform: '' },
  );

  return (
    <div className="divide-y divide-rule">
      <Group title="How Chaps can reach you" note="Optional. Pick one.">
        <div className="flex flex-wrap gap-2" role="group" aria-label="How Chaps can reach you">
          {METHODS.map((m) => (
            <button key={m.key} type="button" className="chip" aria-pressed={value.contactPlatform === m.key} onClick={() => pick(m.key)}>
              {m.label}
            </button>
          ))}
        </div>
        {method && (
          <div className={`mt-3 grid gap-4 ${method.key === 'Other' ? 'sm:grid-cols-2' : 'sm:max-w-md'}`}>
            {method.key === 'Other' && (
              <div>
                <label htmlFor={`${uid}-platform`} className="label">Which app or site</label>
                <input id={`${uid}-platform`} type="text" className="input" placeholder="e.g. WhatsApp"
                  value={value.otherContactPlatform || ''} onChange={(e) => set({ otherContactPlatform: e.target.value })} />
              </div>
            )}
            <div>
              <label htmlFor={`${uid}-info`} className="label">{method.field}</label>
              <input id={`${uid}-info`} type={method.type} inputMode={method.inputMode} className="input"
                placeholder={method.placeholder} autoComplete={method.key === 'Email' ? 'email' : method.key === 'Phone' ? 'tel' : 'off'}
                value={value.contactInfo || ''} onChange={(e) => set({ contactInfo: e.target.value })} />
            </div>
          </div>
        )}
      </Group>

      <Group title="Your preferences">
        <div className="space-y-3">
          <Check
            checked={!!value.contactConsent}
            onChange={(v) => set({ contactConsent: v })}
            title="I'm open to students reaching out for advice"
            note="Usually a quick question about college, your field or your work."
          />
          <Check
            checked={!!value.newsletterConsent}
            onChange={(v) => set({ newsletterConsent: v })}
            title="I'm fine getting the occasional email from the alumni association"
            note="News and the Pride of the Hills magazine, a few times a year."
          />
        </div>
      </Group>

      <Group title="Mailing address" note="Optional. Only the alumni office sees it, for the magazine and event invitations.">
        <label htmlFor={`${uid}-mail`} className="sr-only">Mailing address</label>
        <textarea id={`${uid}-mail`} rows={2} className="input" autoComplete="street-address"
          placeholder={'Street\nCity, State ZIP'}
          value={value.mailingAddress || ''} onChange={(e) => set({ mailingAddress: e.target.value })} />
      </Group>
    </div>
  );
}

function Group({ title, note, children }) {
  return (
    <section className="py-4 first:pt-0 last:pb-0">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {note && <p className="mt-0.5 text-sm text-ink-muted">{note}</p>}
      <div className="mt-2.5">{children}</div>
    </section>
  );
}

function Check({ checked, onChange, title, note }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-current" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block text-sm font-medium text-ink">{title}</span>
        <span className="block text-sm text-ink-muted">{note}</span>
      </span>
    </label>
  );
}
