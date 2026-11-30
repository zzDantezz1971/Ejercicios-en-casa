/* Lighthouse CI: mide la web (velocidad, accesibilidad, buenas prácticas) en cada cambio.
   En local: npx vite build && npx lhci autorun */
module.exports = {
  ci: {
    collect: {
      staticDistDir: './dist',
      url: ['/index.html'],
      numberOfRuns: 1,
      settings: { chromeFlags: '--no-sandbox --headless=new', locale: 'ca' },
    },
    assert: {
      assertions: {
        'categories:performance': ['warn', { minScore: 0.8 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['warn', { minScore: 0.9 }],
      },
    },
    upload: { target: 'filesystem', outputDir: './.lighthouseci/informe' },
  },
};
