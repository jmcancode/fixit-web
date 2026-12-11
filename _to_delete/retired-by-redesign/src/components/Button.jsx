import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import styles from './Button.module.css';

const MotionLink = motion.create(Link);

// Subtle, tactile press + lift. Disabled automatically under reduced motion
// (MotionConfig in main.jsx).
const interaction = {
  whileHover: { y: -1 },
  whileTap: { scale: 0.97 },
  transition: { type: 'spring', stiffness: 500, damping: 30 },
};

// variant: 'primary' | 'outline' | 'ghostLight'   size: 'sm' | 'md' | 'lg'
// Renders a Link (to), an anchor (href), or a button.
export default function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  to,
  href,
  children,
  className = '',
  ...rest
}) {
  const cls = [styles.btn, styles[variant], styles[size], block && styles.block, className]
    .filter(Boolean)
    .join(' ');
  if (rest['aria-disabled']) return <span className={cls} {...rest}>{children}</span>;
  if (to) return <MotionLink to={to} className={cls} {...interaction} {...rest}>{children}</MotionLink>;
  if (href) return <motion.a href={href} className={cls} {...interaction} {...rest}>{children}</motion.a>;
  return <motion.button className={cls} {...interaction} {...rest}>{children}</motion.button>;
}
