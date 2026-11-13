/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

const colors = {
  light: {
    // Legacy aliases (kept for backward compatibility)
    text: '#183126',
    tint: '#28734B',

    // Core surfaces
    background: '#F5F8F5',
    foreground: '#183126',

    // Cards / elevated surfaces
    card: '#FFFFFF',
    cardForeground: '#183126',

    // Primary action color (buttons, links, active states)
    primary: '#28734B',
    primaryForeground: '#ffffff',

    // Secondary / less-emphasis interactive surfaces
    secondary: '#E7F0E9',
    secondaryForeground: '#245A3D',

    // Muted / subdued elements (dividers, timestamps, placeholders)
    muted: '#EDF1ED',
    mutedForeground: '#63746A',

    // Accent highlights (badges, selected items, focus rings)
    accent: '#FFF3C9',
    accentForeground: '#735A13',

    // Destructive actions (delete, error states)
    destructive: '#C9473A',
    destructiveSoft: '#FFF0EF',
    destructiveForeground: '#ffffff',

    // Borders and input outlines
    border: '#D9E3DA',
    input: '#D9E3DA',

    // Colores del semáforo logístico
    signalRed: '#D34B42',
    signalYellow: '#E6B53C',
    signalGreen: '#3B9A61',
  },

  // Border radius (in px). Sync from the sibling web artifact's --radius
  // CSS variable. This value applies to cards, buttons, inputs, and modals.
  radius: 16,
};

export default colors;
