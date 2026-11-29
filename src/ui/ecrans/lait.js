import { html, useState } from '../../../vendor/preact-htm.js';
import { useApp } from '../../contexte.js';
import { peutNoter } from '../../core/droits.js';
import { teteeEnCours } from '../../core/repas.js';
import { dernierRepas } from '../../core/stats.js';
import { Pastilles } from '../composants/pastilles.js';
import { Biberon } from './biberon.js';
import { Tetee } from './tetee.js';

// Biberon et tétée sur un même écran : il s'ouvre sur ce qui a été fait la dernière fois
// (ou sur le chrono d'une tétée en cours), donc un biberon se note toujours en deux touches.
export function Lait() {
  const { store, membre } = useApp();
  const evenements = store.evenements();
  const tetee = peutNoter(membre, 'tetee');
  const [onglet, setOnglet] = useState(() => {
    if (!tetee) return 'biberon';
    if (teteeEnCours(evenements)) return 'tetee';
    return dernierRepas(evenements)?.type === 'tetee' ? 'tetee' : 'biberon';
  });
  const onglets = tetee ? html`<div style="margin-bottom:8px"><${Pastilles} etiquette="Lait" grandes=${true} valeur=${onglet} onChange=${setOnglet}
    options=${[{ valeur: 'biberon', libelle: 'Biberon' }, { valeur: 'tetee', libelle: 'Tétée' }]} /></div>` : null;
  return onglet === 'tetee'
    ? html`<${Tetee} key="tetee" onglets=${onglets} titre="Lait" />`
    : html`<${Biberon} key="biberon" onglets=${onglets} titre=${tetee ? 'Lait' : 'Biberon'} />`;
}
