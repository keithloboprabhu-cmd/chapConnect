import ThemeToggle from '../ThemeToggle';

// The light/dark switch. Pages place it in their own header row rather than
// floating it over content. (The Ivy scheme switch was removed: the app has
// one scheme, Pride of the Hills.)
export default function ThemeControls({ className = '' }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <ThemeToggle />
    </div>
  );
}
