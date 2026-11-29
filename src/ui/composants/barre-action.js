import { html, useRef, useState } from '../../../vendor/preact-htm.js';

// Le grand bouton « Noter » en bas des écrans de saisie, sous le pouce.
// Il ignore les touches pendant 400 ms après l'ouverture de l'écran (un double appui sur la barre
// d'ajout tomberait pile dessus) et pendant l'enregistrement (pas de doublon).
export function BarreAction({ libelle = 'Noter', onClick, desactive = false }) {
  const pret = useRef(performance.now() + 400);
  const [occupe, setOccupe] = useState(false);
  const toucher = async () => {
    if (occupe || performance.now() < pret.current) return;
    setOccupe(true);
    try { await onClick(); } finally { setOccupe(false); }
  };
  return html`<div class="barre-action"><div>
    <button type="button" class="bouton-principal" disabled=${desactive || occupe} onClick=${toucher}>${libelle}</button>
  </div></div>`;
}
