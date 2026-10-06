/** Webpack client stub — never used on the Node server. */
module.exports = {
  existsSync: () => false,
  readFileSync: () => '',
  dirname: (p) => p,
  join: (...parts) => parts.filter(Boolean).join('/'),
  createHash: () => ({
    update() {
      return this;
    },
    digest() {
      return '';
    },
  }),
};
