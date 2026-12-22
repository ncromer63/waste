import base from './v5fe/vite.config.ts';
export default { ...base, root: './v5fe', server: { host: '127.0.0.1', port: 5176, proxy: { '/api': 'http://127.0.0.1:3008' } } };
