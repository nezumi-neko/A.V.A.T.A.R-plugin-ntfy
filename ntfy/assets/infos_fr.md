# Plugin ntfy — A.V.A.T.A.R

![ntfy](../../core/plugins/ntfy/assets/images/ntfy.png =100x*)

Envoie des **notifications push** sur iPhone et tout appareil via [ntfy.sh](https://ntfy.sh), même quand la page WebClient est fermée ou que l'iPhone est hors du réseau local.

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

## Configuration `ntfy.prop`

```json
{
    "server":          "https://ntfy.sh",
    "topic":           "MON-TOPIC-AVATAR",
    "token":           "",
    "skipWhenPresent": true,
    "phoneLabel":      "EXAMPLE-Iphone de David",

    "speakHook": {
        "enabled":    true,
        "keywords":   ["Attention", "Alerte", "Avertissement", "Warning", "Alert", "Erreur"],
        "tone":       "alert",
        "title":      "Avatar",
        "phoneLabel": "EXAMPLE-Iphone de David"
    }
}
```

---


## Compte ntfy.sh

### Version gratuite (sans compte)

ntfy.sh fonctionne **sans compte** pour un usage basique :
- Topics publics accessibles par tous
- Limite : **250 messages/jour** par topic
- Pas de chiffrement des messages
- N'importe qui connaissant ton topic peut envoyer des messages

→ Suffisant pour un usage domestique avec un topic au nom unique.

---

### Créer un compte (optionnel mais recommandé)

Un compte permet de :
- Protéger son topic par un **token d'authentification**
- Augmenter les limites d'envoi
- Accéder aux **topics privés** (uniquement accessible avec le token)

**Étapes :**

1. Aller sur [ntfy.sh](https://ntfy.sh) → cliquer **"Sign up"**
2. Saisir un email et un mot de passe
3. Une fois connecté, aller dans **Account** → **Access tokens**
4. Cliquer **"Create token"** → copier le token généré

**Configurer le token dans `ntfy.prop` :**
```json
"token": "tk_votre_token_ici"
```

**Dans l'app iPhone ntfy :**
- Réglages → **Accounts** → **+ Add account**
- Serveur : `https://ntfy.sh`
- Saisir l'identifiant et mot de passe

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

## Déclenchement depuis un autre plugin (optionnel)

```js
// Notification simple
Avatar.trigger('ntfy', {
    message: 'Le repas est prêt'
});

// Notification complète
Avatar.trigger('ntfy', {
    message:    'Détecteur de fumée déclenché !',
    title:      'Alarme',
    tone:       'alert',
    phoneLabel: 'Iphone de David'
});
```

### Priorités selon le ton

| Ton | Priorité | Comportement iPhone |
|---|---|---|
| `alert` / `error` | 5 — Urgent | Vibre + son même en silencieux |
| `warning` | 4 — High | Son fort |
| `info` / `success` | 3 — Default | Notification normale |
| (aucun) | 3 — Default | Notification normale |

---

## Plugin phoneDetect — Optionnel

le plugin **phoneDetect est optionnel**. Le comportement dépend de la configuration :

| Situation | Comportement |
|---|---|
| phoneDetect **non installé** | Toutes les notifications sont envoyées |
| phoneDetect installé + `skipWhenPresent: false` | Toutes les notifications sont envoyées |
| phoneDetect installé + `skipWhenPresent: true` | Notification uniquement si l'iPhone est absent du Wi-Fi |

Le `phoneLabel` doit correspondre exactement au `label` configuré dans `phoneDetect.prop`.

---

## Présence sur le réseau (skipWhenPresent)

Si `skipWhenPresent: true` et que le plugin **phoneDetect** est installé :
- iPhone **présent sur le Wi-Fi** → notification ignorée (WebClient peut vocaliser)
- iPhone **absent / en 4G** → notification push envoyée

Pour toujours envoyer la notification : `"skipWhenPresent": false`

---

## Test rapide

Depuis un navigateur, aller sur :
```
https://ntfy.sh/MON-TOPIC-AVATAR
```
Cliquer **"Send test notification"** → notification reçue sur l'iPhone ✅

---

Créé pour A.V.A.T.A.R par : **Nezumi**

<br><br>
