import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app';
import './styles/app.css';

const racine = document.getElementById('app');
if (racine) render(<App />, racine);

// Après le chargement de la page, pour ne pas retarder le premier affichage.
registerSW();
