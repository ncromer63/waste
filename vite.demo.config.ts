import base from './vite.config.ts';
export default { ...base, server: { host: '127.0.0.1', port: 5176, proxy: { '/api': 'http://127.0.0.1:3008' } } };
