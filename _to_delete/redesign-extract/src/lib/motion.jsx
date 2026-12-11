// The site's motion vocabulary, matched to xtm-construction.com: the same
// ease, the same distances, the same "once, as it enters" reveals.
//
// Prerendering: reveals below the fold ship hidden (inline opacity 0 from
// framer-motion), exactly as XTM does, and a <noscript> rule in index.html
// shows them when JavaScript is off. The hero does not use these: its entrance
// is CSS keyframes, so it plays from the prerendered HTML on first paint
// without waiting for React (see styles/Hero.css).
//
// Reduced motion: <MotionConfig reducedMotion="user"> (main.jsx) drops the
// movement and keeps the fade. Scroll-linked effects check useReducedMotion()
// themselves and render their final state.
import { motion } from "framer-motion";

export const EASE = [0.22, 1, 0.36, 1];

// Critically damped, no overshoot: the default for anything that moves in
// response to a tap (Apple's damping 1.0, response ~0.35s).
export const SPRING = { type: "spring", bounce: 0, duration: 0.35 };

/** XTM's section reveal: up 40px and in, once, when 30% is visible. */
export const reveal = (delay = 0, y = 40) => ({
  initial: { opacity: 0, y },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.3 },
  transition: { duration: 0.8, delay, ease: EASE },
  "data-reveal": "",
});

export function Reveal({ as = "div", delay = 0, y = 40, children, ...rest }) {
  const Tag = motion[as] || motion.div;
  return (
    <Tag {...reveal(delay, y)} {...rest}>
      {children}
    </Tag>
  );
}

export { motion };
