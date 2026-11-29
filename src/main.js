import { html, render } from '../vendor/preact-htm.js';
import { createStore } from './data/store.js';
import { createLocalAdapter } from './data/local.js';
import { App } from './app.js';

const racine = document.getElementById('app');
const store = createStore(createLocalAdapter());
try {
  await store.charger();
  render(html`<${App} store=${store} />`, racine);
} catch (err) {
  racine.innerHTML = '<main class="page"><p style="padding-top:40px">L\'Arche ne peut pas lire ses données sur ce téléphone. Vérifiez que la navigation privée est désactivée, puis rouvrez l\'appli.</p></main>';
  console.error(err);
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
