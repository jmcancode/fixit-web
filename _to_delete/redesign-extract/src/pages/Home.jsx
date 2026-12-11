import Hero from '../components/Hero.jsx';
import HowItWorks from '../components/HowItWorks.jsx';
import Covered from '../components/Covered.jsx';
import Plans from '../components/Plans.jsx';
import Crew from '../components/Crew.jsx';
import Faq from '../components/Faq.jsx';
import Start from '../components/Start.jsx';

// One page, one job: get a homeowner from "is this for me?" to a plan. Section
// order and motion follow xtm-construction.com: hero, a statement that fills
// in as you read, the pinned sideways strip, cards, the gallery, the close.
export default function Home() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <Covered />
      <Plans />
      <Crew />
      <Faq />
      <Start />
    </>
  );
}
