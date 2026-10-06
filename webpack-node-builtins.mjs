import path from 'path';

const NODE_MODS = ['fs', 'path', 'crypto', 'node:fs', 'node:path', 'node:crypto'];

/** Keep fs/path off the client graph; leave them as Node externals on the server. */
export function applyNodeBuiltinWebpack(config, { isServer, dir }) {
  const empty = path.join(dir, 'webpack-empty.cjs');
  const extra = ({ request }, callback) => {
    if (request && NODE_MODS.includes(request)) {
      return callback(null, `commonjs ${request.replace(/^node:/, '')}`);
    }
    callback();
  };
  const prev = config.externals;
  config.externals = Array.isArray(prev) ? [...prev, extra] : prev ? [prev, extra] : [extra];
  if (!isServer) {
    const aliases = {};
    for (const m of NODE_MODS) aliases[m] = empty;
    config.resolve.alias = { ...(config.resolve.alias || {}), ...aliases };
    config.resolve.fallback = {
      ...(config.resolve.fallback || {}),
      fs: false,
      path: false,
      crypto: false,
    };
  }
  return config;
}
