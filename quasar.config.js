import { configure } from 'quasar/wrappers';
export default configure(() => ({
  boot: [], css: [], extras: ['material-icons'],
  build: { target: { browser: ['es2022', 'firefox115', 'chrome115', 'safari15'] }, vueRouterMode: 'hash' },
  devServer: { open: true, port: 9000 },
  framework: { config: {}, plugins: [] },
  animations: [],
}));
