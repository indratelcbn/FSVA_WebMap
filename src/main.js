import { createApp } from 'vue';
import { Quasar } from 'quasar';
import '@quasar/extras/material-icons/material-icons.css';
import 'quasar/src/css/index.sass';
import 'maplibre-gl/dist/maplibre-gl.css';
import App from './App.vue';
createApp(App).use(Quasar, { config: { brand: { primary: '#166534', secondary: '#0f766e', accent: '#d97706' } } }).mount('#q-app');
