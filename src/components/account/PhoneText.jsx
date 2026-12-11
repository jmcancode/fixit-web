import { Fragment } from 'react';
import { useCopy } from '../../lib/copy.js';
import { telHref } from '../../lib/format.js';

// Copy with {phone} in it, wherever the owner put it, with the number as a
// tappable link.
export default function PhoneText({ text }) {
  const { t, content } = useCopy();
  const phone = content.config.support.phone;
  const parts = t(text, { phone: '\u0000' }).split('\u0000');
  return parts.map((part, i) => (
    <Fragment key={i}>
      {part}
      {i < parts.length - 1 && (
        <a href={telHref(phone)} className="acct-inline-link">
          {phone}
        </a>
      )}
    </Fragment>
  ));
}
