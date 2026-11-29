// Noter, modifier, supprimer : toujours avec un message et « Annuler », puis retour à l'accueil.
import { useApp } from '../../contexte.js';
import { verifierPlage } from '../../core/temps.js';

export function useEnregistrement() {
  const { store, membre, toast, naviguer, executer, celebrer, apercu } = useApp();
  // En aperçu (« voir l'appli comme… »), rien n'est enregistré : la note serait au nom d'un autre.
  const bloqueParApercu = () => { if (apercu) toast("Aperçu : rien n'est enregistré. Touchez « Revenir » en haut."); return Boolean(apercu); };

  async function noter(type, { debut, fin = null }, donnees, message, { actions = [], retour = '/', fete = 'colombe', apres = null, futur = false } = {}) {
    if (bloqueParApercu()) return { erreur: null };
    const d = debut ?? new Date();
    const erreur = futur ? null : verifierPlage(d, fin, new Date());
    if (erreur) return { erreur };
    const e = await executer(store.ajouterEvenement(type, { debut: d, fin, donnees }, membre.id));
    if (!e) return { erreur: null };
    // « apres » fait le travail lié (ex. marquer les pots utilisés) et renvoie de quoi le défaire.
    const defaire = apres ? await executer(apres(e)) : null;
    toast(message, {
      annuler: async () => { await executer(store.supprimerEvenement(e.id)); if (defaire) await executer(defaire()); },
      actions: actions.map((a) => ({ ...a, faire: () => a.faire(e) })),
    });
    if (fete) celebrer(fete);
    if (retour) naviguer(retour);
    return { evenement: e };
  }

  async function enregistrer(evt, patch, message = 'Modification enregistrée', { retour = '/', futur = false } = {}) {
    if (bloqueParApercu()) return { erreur: null };
    const debut = patch.debut ?? new Date(evt.debut);
    const fin = 'fin' in patch ? patch.fin : evt.fin ? new Date(evt.fin) : null;
    const erreur = futur ? null : verifierPlage(debut, fin, new Date());
    if (erreur) return { erreur };
    const avant = { debut: evt.debut, fin: evt.fin, donnees: evt.donnees };
    const e = await executer(store.modifierEvenement(evt.id, patch));
    if (!e) return { erreur: null };
    toast(message, { annuler: () => executer(store.modifierEvenement(evt.id, avant)) });
    if (retour) naviguer(retour);
    return { evenement: e };
  }

  async function supprimer(evt, { retour = '/' } = {}) {
    if (bloqueParApercu()) return;
    await executer(store.supprimerEvenement(evt.id));
    toast('Note supprimée', { annuler: () => executer(store.restaurerEvenement(evt.id)) });
    if (retour) naviguer(retour);
  }

  return { noter, enregistrer, supprimer };
}
