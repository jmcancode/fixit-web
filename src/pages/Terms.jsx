import { LegalDoc } from '../components/LegalPage.jsx';

// Edited in the XTM admin: Plans + content > Legal pages > Plan terms. Plan
// names, prices, categories, the guarantee and the fine print fill in from the
// live content through {tokens}, so this page can't drift from the plans.
export default function Terms() {
  return <LegalDoc page="terms" />;
}
