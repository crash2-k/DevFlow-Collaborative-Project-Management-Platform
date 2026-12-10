import { useTheme } from '../../shared/theme/ThemeProvider.jsx';

export default function ThemePreference() {
  const { preference, theme, setPreference } = useTheme();

  return (
    <section className="preference-card" aria-labelledby="theme-title">
      <div className="preference-copy">
        <span className="section-kicker">APPEARANCE</span>
        <h2 id="theme-title">Theme preference</h2>
        <p>Choose the look that feels comfortable. System follows your device setting automatically.</p>
      </div>
      <div className="preference-control">
        <label htmlFor="theme-preference">Color theme</label>
        <select
          id="theme-preference"
          value={preference}
          onChange={(event) => setPreference(event.target.value)}
        >
          <option value="system">System default</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
        <p className="theme-status" role="status">
          Currently using {theme} theme
        </p>
      </div>
    </section>
  );
}
