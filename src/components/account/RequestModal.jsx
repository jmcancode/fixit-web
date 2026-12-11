import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from '../../lib/api.js';
import '../../styles/modal.css';

// The 3-step project request from xtm-construction.com/dashboard, so both
// account pages ask the same way. It lands in XTM's quote requests through
// fixit-server (POST /v1/me/projects). Copied from
// xtmcon-web/src/components/NewRequestModal.jsx: change both together.

const SERVICES = [
  'Home renovation/remodel',
  'Roofing Services',
  'Foundation repair and waterproofing',
  'Deck & Patio',
  'Plumbing',
  'Electrical',
  'HVAC',
  'Demolition',
  'Lead abatement',
  'Mold remediation',
  'Asbestos abatement',
  'Painting',
  'Flooring',
  'Residential Construction',
  'Commercial Construction',
  'Renovations & Additions',
  'Sustainable Construction',
  'Interior Design',
  'Exterior Design',
  'Other',
];

const TIMEFRAMES = [
  { id: 'past', label: 'Past', desc: 'Work we already finished. Warranty, repair, or a follow-up.' },
  { id: 'current', label: 'Current', desc: 'Active project I need help with now.' },
  { id: 'future', label: 'Future', desc: 'Not started yet. Still working out scope or timing.' },
];

const STATES = [
  ['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'],
  ['CA', 'California'], ['CO', 'Colorado'], ['CT', 'Connecticut'],
  ['DE', 'Delaware'], ['DC', 'District of Columbia'], ['FL', 'Florida'],
  ['GA', 'Georgia'], ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'],
  ['IN', 'Indiana'], ['IA', 'Iowa'], ['KS', 'Kansas'], ['KY', 'Kentucky'],
  ['LA', 'Louisiana'], ['ME', 'Maine'], ['MD', 'Maryland'],
  ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'],
  ['MS', 'Mississippi'], ['MO', 'Missouri'], ['MT', 'Montana'],
  ['NE', 'Nebraska'], ['NV', 'Nevada'], ['NH', 'New Hampshire'],
  ['NJ', 'New Jersey'], ['NM', 'New Mexico'], ['NY', 'New York'],
  ['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'],
  ['OK', 'Oklahoma'], ['OR', 'Oregon'], ['PA', 'Pennsylvania'],
  ['RI', 'Rhode Island'], ['SC', 'South Carolina'], ['SD', 'South Dakota'],
  ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['VT', 'Vermont'],
  ['VA', 'Virginia'], ['WA', 'Washington'], ['WV', 'West Virginia'],
  ['WI', 'Wisconsin'], ['WY', 'Wyoming'],
];

const TITLES = { 1: 'When is this happening?', 2: 'About the project', 3: 'How to reach you' };

const ZIP = /^\d{5}(-\d{4})?$/;

const initial = (me, email) => ({
  title: '',
  serviceType: 'Home renovation/remodel',
  timeframe: 'current',
  description: '',
  targetDate: '',
  streetNumber: '',
  streetName: '',
  city: '',
  state: 'TX',
  zip: '',
  name: [me?.firstName, me?.lastName].filter(Boolean).join(' '),
  email: me?.email || email || '',
  phone: me?.phone || '',
});

// The address is optional, but once someone starts it every part is needed.
// State has a default, so it doesn't count as starting.
const addressStarted = (f) => [f.streetNumber, f.streetName, f.city, f.zip].some((v) => v.trim());

const missingAddressParts = (f) =>
  [
    [f.streetNumber, 'street number'],
    [f.streetName, 'street name'],
    [f.city, 'city'],
    [f.zip, 'ZIP'],
  ]
    .filter(([v]) => !v.trim())
    .map(([, label]) => label);

const listOf = (items) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

const addressLine = (f) =>
  `${f.streetNumber.trim()} ${f.streetName.trim()}, ${f.city.trim()}, ${f.state} ${f.zip.trim()}`;

export default function RequestModal({ open, onClose, onCreated, me, email, token }) {
  const [form, setForm] = useState(() => initial(me, email));
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(initial(me, email));
      setStep(1);
      setError('');
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open, me, email]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const next = () => {
    setError('');
    if (step === 1 && !form.timeframe) return setError('Pick a timeframe.');
    if (step === 2) {
      if (!form.title.trim()) return setError('Add a short title.');
      if (!form.description.trim()) return setError('Add a description of the work.');
      if (addressStarted(form)) {
        const missing = missingAddressParts(form);
        if (missing.length) return setError(`Add the ${listOf(missing)} to finish the address.`);
        if (!ZIP.test(form.zip.trim())) return setError('ZIP should be 5 digits, like 78261.');
      }
    }
    return setStep((s) => Math.min(3, s + 1));
  };
  const back = () => setStep((s) => Math.max(1, s - 1));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      return setError('Name, email, and phone are required.');
    }
    const hasAddress = addressStarted(form);
    setSubmitting(true);
    try {
      const project = await api.createProject(await token(), {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        serviceType: form.serviceType,
        project: form.description.trim(),
        title: form.title.trim(),
        timeframe: form.timeframe,
        targetDate: form.targetDate || undefined,
        ...(hasAddress
          ? {
              streetNumber: form.streetNumber.trim(),
              streetName: form.streetName.trim(),
              city: form.city.trim(),
              state: form.state,
              zip: form.zip.trim(),
            }
          : {}),
      });
      onCreated?.(project);
      onClose();
    } catch (err) {
      setError(err.message || 'Something went wrong. Try again.');
    } finally {
      setSubmitting(false);
    }
    return undefined;
  };

  if (!open) return null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        className="modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onClose}
      >
        <motion.div
          className="modal"
          role="dialog"
          aria-modal="true"
          aria-label="New project request"
          data-lenis-prevent
          initial={{ opacity: 0, y: 30, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.97 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
        >
          <header className="modal-head">
            <div>
              <span className="eyebrow">Step {step} of 3</span>
              <h2 className="modal-title">{TITLES[step]}</h2>
            </div>
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </header>

          <div className="modal-progress">
            <span style={{ width: `${(step / 3) * 100}%` }} />
          </div>

          <form onSubmit={submit} className="modal-form" noValidate>
            {step === 1 && (
              <div className="modal-step">
                <div className="modal-cards">
                  {TIMEFRAMES.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      className={`modal-card ${form.timeframe === t.id ? 'is-active' : ''}`}
                      aria-pressed={form.timeframe === t.id}
                      onClick={() => setForm((f) => ({ ...f, timeframe: t.id }))}
                    >
                      <span className="modal-card-label">{t.label}</span>
                      <span className="modal-card-desc">{t.desc}</span>
                    </button>
                  ))}
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="reqService">
                    Service type
                  </label>
                  <select id="reqService" className="form-select" value={form.serviceType} onChange={update('serviceType')}>
                    {SERVICES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="modal-step">
                <div className="modal-row modal-row--title">
                  <div className="mb-3">
                    <label className="form-label" htmlFor="reqTitle">
                      Project title
                    </label>
                    <input
                      id="reqTitle"
                      className="form-control"
                      type="text"
                      value={form.title}
                      onChange={update('title')}
                      placeholder="e.g. Kitchen remodel"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label" htmlFor="reqDate">
                      {form.timeframe === 'past' ? 'Originally completed' : 'Target date'}
                    </label>
                    <input
                      id="reqDate"
                      className="form-control"
                      type="date"
                      value={form.targetDate}
                      onChange={update('targetDate')}
                    />
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="reqDesc">
                    Description
                  </label>
                  <textarea
                    id="reqDesc"
                    className="form-control"
                    rows={4}
                    value={form.description}
                    onChange={update('description')}
                    placeholder="Scope, materials, square footage, and anything else we should know."
                  />
                </div>

                <fieldset className="modal-fieldset">
                  <legend className="visually-hidden">Project address</legend>
                  <div className="modal-row modal-row--street">
                    <div className="mb-3">
                      <label className="form-label" htmlFor="reqStreetNumber">
                        Street number
                      </label>
                      <input
                        id="reqStreetNumber"
                        className="form-control"
                        type="text"
                        inputMode="numeric"
                        value={form.streetNumber}
                        onChange={update('streetNumber')}
                        placeholder="22100"
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label" htmlFor="reqStreetName">
                        Street name
                      </label>
                      <input
                        id="reqStreetName"
                        className="form-control"
                        type="text"
                        value={form.streetName}
                        onChange={update('streetName')}
                        placeholder="Akin Path"
                      />
                    </div>
                  </div>
                  <div className="modal-row modal-row--city">
                    <div className="mb-3">
                      <label className="form-label" htmlFor="reqCity">
                        City
                      </label>
                      <input
                        id="reqCity"
                        className="form-control"
                        type="text"
                        autoComplete="address-level2"
                        value={form.city}
                        onChange={update('city')}
                        placeholder="San Antonio"
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label" htmlFor="reqState">
                        State
                      </label>
                      <select
                        id="reqState"
                        className="form-select"
                        autoComplete="address-level1"
                        value={form.state}
                        onChange={update('state')}
                      >
                        {STATES.map(([code, name]) => (
                          <option key={code} value={code}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="mb-3">
                      <label className="form-label" htmlFor="reqZip">
                        ZIP
                      </label>
                      <input
                        id="reqZip"
                        className="form-control"
                        type="text"
                        inputMode="numeric"
                        autoComplete="postal-code"
                        maxLength={10}
                        value={form.zip}
                        onChange={update('zip')}
                        placeholder="78261"
                      />
                    </div>
                  </div>
                </fieldset>
              </div>
            )}

            {step === 3 && (
              <div className="modal-step">
                <div className="modal-row">
                  <div className="mb-3">
                    <label className="form-label" htmlFor="reqName">
                      Name
                    </label>
                    <input
                      id="reqName"
                      className="form-control"
                      type="text"
                      autoComplete="name"
                      value={form.name}
                      onChange={update('name')}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label" htmlFor="reqPhone">
                      Phone
                    </label>
                    <input
                      id="reqPhone"
                      className="form-control"
                      type="tel"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={update('phone')}
                      placeholder="(210) 555-0100"
                    />
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="reqEmail">
                    Email
                  </label>
                  <input
                    id="reqEmail"
                    className="form-control"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={update('email')}
                  />
                </div>

                <div className="modal-summary">
                  <h4>Summary</h4>
                  <ul>
                    <li>
                      <span>Timeframe</span>
                      <strong>{form.timeframe}</strong>
                    </li>
                    <li>
                      <span>Service</span>
                      <strong>{form.serviceType}</strong>
                    </li>
                    <li>
                      <span>Title</span>
                      <strong>{form.title || 'Not set'}</strong>
                    </li>
                    <li>
                      <span>Target date</span>
                      <strong>{form.targetDate || 'Not set'}</strong>
                    </li>
                    <li className="is-wide">
                      <span>Address</span>
                      <strong className="is-plain">{addressStarted(form) ? addressLine(form) : 'Not set'}</strong>
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {error && (
              <div className="modal-error" role="alert">
                {error}
              </div>
            )}

            <footer className="modal-foot">
              <button type="button" className="modal-ghost" onClick={step === 1 ? onClose : back}>
                {step === 1 ? 'Cancel' : 'Back'}
              </button>
              {step < 3 ? (
                <button type="button" className="modal-primary" onClick={next}>
                  Continue
                </button>
              ) : (
                <button type="submit" className="modal-primary" disabled={submitting}>
                  {submitting ? 'Submitting' : 'Submit request'}
                </button>
              )}
            </footer>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body,
  );
}
