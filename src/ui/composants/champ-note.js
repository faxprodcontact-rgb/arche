import { html, useState } from '../../../vendor/preact-htm.js';

// Une note libre, repliée par défaut.
export function ChampNote({ valeur, onChange, etiquette = 'Note', invite = 'Ajouter une note' }) {
  const [ouvert, setOuvert] = useState(Boolean(valeur));
  if (!ouvert) return html`<button type="button" class="bouton-lien" onClick=${() => setOuvert(true)}>${invite}</button>`;
  return html`<label class="champ"><span>${etiquette}</span>
    <textarea rows="3" value=${valeur ?? ''} onInput=${(e) => onChange(e.currentTarget.value)}></textarea></label>`;
}
