// Apply the saved light/dark theme before first paint (see src/lib/theme.ts).
try {
  var t = localStorage.getItem('studio-theme')
  if (t !== 'light' && t !== 'dark') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  document.documentElement.dataset.theme = t
} catch (e) {}
