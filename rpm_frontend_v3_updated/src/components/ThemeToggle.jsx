import { useTheme } from './ThemeContext';

export default function ThemeToggle({ placement = 'floating' }) {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === 'dark';
  return (
    <button className={`theme-toggle ${placement === 'sidebar' ? 'theme-toggle-sidebar' : ''}`} onClick={toggleTheme} aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`} title={`Switch to ${dark ? 'light' : 'dark'} theme`}>
      <span className="theme-icon">{dark ? '☀️' : '🌙'}</span>
      <span className="theme-label">{dark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
