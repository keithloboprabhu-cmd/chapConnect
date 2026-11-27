import { BACKGROUNDS } from '../utils/smartSearch';

// Optional details that let Chaps find each other by background. Nothing here
// is required, and gender and background are searchable only when shared.
export default function IdentityFields({ value = {}, onChange }) {
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="id-gender" className="label">Gender</label>
          <select id="id-gender" className="input cursor-pointer" value={value.gender || ''} onChange={set('gender')}>
            <option value="">Prefer not to say</option>
            <option value="female">Woman</option>
            <option value="male">Man</option>
            <option value="non-binary">Non-binary</option>
          </select>
        </div>
        <div>
          <label htmlFor="id-bg" className="label">Background</label>
          <select id="id-bg" className="input cursor-pointer" value={value.background || ''} onChange={set('background')}>
            <option value="">Prefer not to say</option>
            {BACKGROUNDS.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
      </div>
      <label className="flex items-start gap-3 text-sm text-ink">
        <input type="checkbox" className="mt-0.5 w-4 h-4 accent-current" checked={!!value.shareIdentity} onChange={set('shareIdentity')} />
        <span>Let other Chaps find me by gender and background, for things like “women in software”. Off unless you tick it.</span>
      </label>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="id-li" className="label">LinkedIn <span className="font-normal text-ink-faint">(optional)</span></label>
          <input id="id-li" type="text" inputMode="url" autoComplete="url" className="input" placeholder="linkedin.com/in/you" value={value.linkedin || ''} onChange={set('linkedin')} />
        </div>
        <div>
          <label htmlFor="id-minor" className="label">Minor <span className="font-normal text-ink-faint">(optional)</span></label>
          <input id="id-minor" type="text" className="input" placeholder="e.g. Spanish" value={value.minor || ''} onChange={set('minor')} />
        </div>
      </div>
      <div>
        <label htmlFor="id-mail" className="label">Mailing address <span className="font-normal text-ink-faint">(optional)</span></label>
        <textarea id="id-mail" rows={2} className="input" value={value.mailingAddress || ''} onChange={set('mailingAddress')} />
        <p className="mt-1.5 text-sm text-ink-faint">Only the alumni office sees this, for the magazine and event invitations. Other Chaps never do.</p>
      </div>
    </div>
  );
}
