// app.json holds the settings. This adds one that depends on where the web version is hosted:
// GitHub Pages serves the app from a folder (/AutoRadar), not from the top of a website.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, baseUrl: process.env.WEB_BASE_URL ?? '' },
});
