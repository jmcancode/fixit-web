import { LegalDoc } from '../components/LegalPage.jsx';

// Linked from the App Store and Google Play listings. Edited in the XTM admin:
// Plans + content > Legal pages > Privacy policy. Keep it in step with what the
// app and fixit-server actually collect (see DATA_MODEL.md).
export default function Privacy() {
  return <LegalDoc page="privacy" />;
}
