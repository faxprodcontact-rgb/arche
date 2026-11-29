import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { versSaisieLocale, depuisSaisieLocale } from '../../core/temps.js';
import { Pastilles } from './pastilles.js';

// valeur : une Date, ou null pour « maintenant » (résolu au moment de noter).
export function ChoixHeure({ valeur, onChange, etiquette = 'Quand ?' }) {
  const { maintenant } = useApp();
  const [mode, setMode] = useState(valeur ? 'autre' : 'maintenant');
  const choisir = (m) => {
    setMode(m);
    if (m === 'maintenant') onChange(null);
    else if (m === 'autre') onChange(valeur ?? new Date(maintenant));
    else onChange(new Date(Date.now() - m * 60000));
  };
  return html`<div class="pile">
    <${Pastilles} etiquette=${etiquette} valeur=${mode} onChange=${choisir} options=${[
      { valeur: 'maintenant', libelle: 'Maintenant' },
      { valeur: 15, libelle: 'Il y a 15 min' },
      { valeur: 30, libelle: '30 min' },
      { valeur: 60, libelle: '1 h' },
      { valeur: 'autre', libelle: 'Autre heure' },
    ]} />
    ${mode === 'autre' ? html`<label class="champ"><span>Date et heure</span>
      <input type="datetime-local" value=${versSaisieLocale(valeur ?? maintenant)} max=${versSaisieLocale(new Date(Date.now() + 5 * 60000))}
        onInput=${(e) => { const d = depuisSaisieLocale(e.currentTarget.value); if (d) onChange(d); }} />
    </label>` : null}
  </div>`;
}
