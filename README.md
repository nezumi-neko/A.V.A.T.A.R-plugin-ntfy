# Plugin ntfy — A.V.A.T.A.R

Envoie des **notifications push** sur iPhone (et tout appareil) via [ntfy.sh](https://ntfy.sh), même quand la page WebClient est fermée.

---

## Installation

**1. Installer l'app ntfy sur l'iPhone**
App Store → chercher **ntfy** (gratuit, par Philipp Heckel)

**2. S'abonner au topic**
Dans l'app ntfy → tap **+** → saisir le topic : `MON-TOPIC-AVATAR` → **Subscribe**

**3. Copier le plugin**

```
<AVATAR>/resources/app/core/plugins/ntfy/
```

**4. Redémarrer Avatar**

---

## Commandes vocales

| Commande | Effet |
|---|---|
| *"Sarah, test notification"* ou *"Sarah, test ntfy"* | Envoie une notification de test sur l'iPhone |
| *"Sarah, envoie une notification"* | Envoie le texte qui suit comme notification |
| *"Sarah, notifie moi du repas"* | Envoie "du repas" comme notification |

---

## Déclenchement automatique via Speak Hook

Quand `speakHook.enabled = true`, **tous les speaks d'Avatar** sont interceptés automatiquement. Si le message commence par un des mots-clés configurés, une notification push est envoyée en parallèle — sans modifier aucun autre plugin.

### Mots-clés par défaut

```
Attention / Alerte / Avertissement / Warning / Alert / Erreur
```

### Exemple

> Avatar dit : *"Attention ! La batterie est faible : 15 pourcent."*
> → Notification push reçue sur l'iPhone automatiquement ✅

Pour ajouter un mot-clé, éditer `speakHook.keywords` dans `ntfy.prop`.

---


<br><br>
