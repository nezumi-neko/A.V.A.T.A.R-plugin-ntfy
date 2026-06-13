import https from 'node:https';
import http  from 'node:http';
import path  from 'node:path';
import url   from 'node:url';

const __dirname = url.fileURLToPath(new URL('.', import.meta.url));

// ─── Configuration par défaut ─────────────────────────────────────────────────
const DEFAULT_SERVER = 'https://ntfy.sh';
const DEFAULT_TOPIC  = 'nezumineko-avatar';

// ─── Priorités ntfy selon le ton ─────────────────────────────────────────────
// https://docs.ntfy.sh/publish/#message-priority
const TONE_PRIORITY = {
    alert:   '5',  // urgent — vibre + son même en mode silencieux
    warning: '4',  // high
    error:   '5',  // urgent
    success: '3',  // default
    info:    '3',  // default
    '':      '3'   // default
};

// Noms de tags ntfy (pas d'emojis dans les headers HTTP)
// Liste complète : https://docs.ntfy.sh/emojis/
const TONE_TAGS = {
    alert:   'rotating_light',
    warning: 'warning',
    error:   'x',
    success: 'white_check_mark',
    info:    'information_source',
    '':      'loudspeaker'
};

// ═════════════════════════════════════════════════════════════════════════════
// INIT
// ═════════════════════════════════════════════════════════════════════════════
export async function init() {
    if (!await Avatar.lang.addPluginPak('ntfy')) {
        return error('ntfy: unable to load language pak files');
    }

    // ── Écoute inter-plugins ──────────────────────────────────────────────────
    Avatar.listen('ntfy', async (data) => {
        if (!data?.message) return warn('[ntfy] trigger reçu sans message');
        await sendNotification(data);
    });

    // ── Monkey-patch Avatar.speak ─────────────────────────────────────────────
    // Intercepte TOUS les speaks de tous les plugins
    // Si le message commence par un mot-clé configuré → envoie aussi via ntfy
    installSpeakHook();

    // info('[ntfy] Plugin initialisé — topic: ' + (Config.modules.ntfy?.topic || DEFAULT_TOPIC), 'ntfy');
}

// ─────────────────────────────────────────────────────────────────────────────
// MONKEY-PATCH Avatar.speak
// Intercepte tous les speaks pour détecter les mots-clés déclencheurs ntfy
// Config dans ntfy.prop :
// "speakHook": {
//     "enabled": true,
//     "keywords": ["Attention", "Alerte", "Avertissement", "Warning", "Alert"],
//     "tone": "alert",
//     "phoneLabel": "Iphone de David"
// }
// ─────────────────────────────────────────────────────────────────────────────
function installSpeakHook() {
    const cfg  = Config.modules.ntfy;
    const hook = cfg?.speakHook;

    if (!hook?.enabled) return;

    // Déjà patché — évite le double hook si Avatar recharge le plugin
    if (Avatar.speak._ntfyPatched) return;

    const keywords    = hook.keywords || ['Attention', 'Alerte', 'Avertissement', 'Warning', 'Alert'];
    const tone        = hook.tone        || 'alert';
    const phoneLabel  = hook.phoneLabel  || cfg.phoneLabel || '';
    const title       = hook.title       || cfg.defaultTitle || 'Avatar';

    // Sauvegarder la fonction originale
    const _originalSpeak = Avatar.speak.bind(Avatar);

    // Remplacer Avatar.speak
    Avatar.speak = function(text, client, callback) {
        // Appeler la fonction originale en premier
        _originalSpeak(text, client, callback);

        // Vérifier si le message commence par un mot-clé
        if (typeof text === 'string' && text.trim().length > 0) {
            const textLow = text.trim().toLowerCase();
            const matched = keywords.some(kw => textLow.startsWith(kw.toLowerCase()));

            if (matched) {
                info(`[ntfy] Hook speak détecté: "${text.substring(0, 50)}..."`, 'ntfy');
                // Envoyer en arrière-plan sans bloquer le speak
                setImmediate(() => {
                    sendNotification({
                        message:    text,
                        title,
                        tone,
                        phoneLabel
                    }).catch(e => warn('[ntfy] hook erreur: ' + e.message));
                });
            }
        }
    };

    // Marquer comme patché
    Avatar.speak._ntfyPatched = true;
    // info('[ntfy] Hook Avatar.speak installé — mots-clés: ' + keywords.join(', '), 'ntfy');
}

// ═════════════════════════════════════════════════════════════════════════════
// ACTION (commandes vocales)
// ═════════════════════════════════════════════════════════════════════════════
export async function action(data, callback) {
    try {
        const Locale = await Avatar.lang.getPak('ntfy', data.language);
        if (!Locale) throw new Error(`ntfy: pak '${data.language}' introuvable`);

        const cmd = data?.action?.command;

        // ── Envoyer une notification vocale ───────────────────────────────────
        if (cmd === 'send') {
            const tokens  = data.tokens || [];
            const message = tokens.join(' ').trim() || 'Notification Avatar';

            info('[ntfy]:', cmd, L.get('plugin.from'), data.client);

            const ok = await sendNotification({
                message,
                title: 'Avatar',
                tone:  ''
            });

            const msg = ok
                ? Locale.get('message.sent')
                : Locale.get('message.error');

            Avatar.speak(msg, data.client, () => {
                Avatar.Speech.end(data.client);
                callback();
            });
            return;
        }

        // ── Test ──────────────────────────────────────────────────────────────
        if (cmd === 'test') {
            info('[ntfy] test notification', L.get('plugin.from'), data.client);
            const ok = await sendNotification({
                message: 'Test de notification Avatar ! 🎉',
                title:   'ntfy — Test',
                tone:    'success'
            });
            const msg = ok
                ? Locale.get('message.testOk')
                : Locale.get('message.error');
            Avatar.speak(msg, data.client, () => {
                Avatar.Speech.end(data.client);
                callback();
            });
            return;
        }

        callback();

    } catch (err) {
        error('ntfy error:', err?.message || err);
        callback();
    }
}

// ═════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═════════════════════════════════════════════════════════════════════════════

// Vérifie si un téléphone est présent sur le réseau
// Lit directement global._phoneDetectState exposé par phoneDetect.js
// Synchrone et fiable — pas de trigger/listen
function isPhonePresent(phoneLabel) {
    return new Promise((resolve) => {
        try {
            const state = global._phoneDetectState;

            if (!state || Object.keys(state).length === 0) {
                warn('[ntfy] phoneDetect non disponible');
                return resolve(false);
            }

            // Chercher le téléphone par label dans la config phoneDetect
            const phones = Config.modules.phoneDetect?.phones || [];
            const phone  = phones.find(p =>
                p.label.toLowerCase().includes(phoneLabel.toLowerCase()) ||
                phoneLabel.toLowerCase().includes(p.label.toLowerCase())
            );

            if (!phone) {
                warn(`[ntfy] "${phoneLabel}" non trouvé dans phoneDetect.prop`);
                return resolve(false);
            }

            const mac      = String(phone.mac || '').trim().toLowerCase().replace(/-/g, ':');
            const presence = state[mac]?.currentPresence === true;

            if (!presence) info(`[ntfy] "${phoneLabel}" absent — notification envoyée`, 'ntfy');
            else            info(`[ntfy] "${phoneLabel}" présent — notification ignorée`, 'ntfy');
            resolve(presence);

        } catch (err) {
            warn('[ntfy] isPhonePresent erreur: ' + err.message + ' — notif envoyée');
            resolve(false);
        }
    });
}

// ═════════════════════════════════════════════════════════════════════════════
// FONCTION PRINCIPALE — envoyer une notification ntfy
// ═════════════════════════════════════════════════════════════════════════════
export async function sendNotification(opts = {}) {
    const cfg = Config.modules.ntfy || {};

    const server   = (opts.server || cfg.server || DEFAULT_SERVER).replace(/\/$/, '');
    const topic    = opts.topic   || cfg.topic  || DEFAULT_TOPIC;
    const message  = opts.message || '';
    const tone     = (opts.tone   || '').toLowerCase();
    const title    = opts.title   || cfg.defaultTitle || 'Avatar';
    const priority = opts.priority || TONE_PRIORITY[tone] || '3';
    const click    = opts.click   || cfg.defaultClick  || '';

    // ── Vérification présence via phoneDetect ─────────────────────────────────
    // Si skipWhenPresent = true ET que le téléphone associé est sur le réseau
    // → on n'envoie pas la notification (il peut recevoir via WebClient)
    if (cfg.skipWhenPresent === true) {
        const phoneLabel = opts.phoneLabel || cfg.phoneLabel || '';
        if (phoneLabel && await isPhonePresent(phoneLabel)) {
            info(`[ntfy] Notification ignorée — "${phoneLabel}" est présent sur le réseau`, 'ntfy');
            return true;
        }
    }

    // Tags : nom ntfy du ton + tags personnalisés (pas d'emojis dans les headers)
    const toneTag = TONE_TAGS[tone] || TONE_TAGS[''];
    const tags    = [toneTag, ...(opts.tags || cfg.defaultTags || [])]
                        .filter(Boolean)
                        .join(',');

    // Corps de la requête
    const body = message;

    // Headers ntfy — valeurs ASCII uniquement (pas d'emojis ni UTF-8)
    const headers = {
        'Title':    Buffer.from(title, 'utf8').toString('latin1').replace(/[^\x20-\x7E]/g, ''),
        'Priority': priority,
        'Tags':     tags
    };

    if (click)               headers['Click'] = click;
    if (cfg.token)           headers['Authorization'] = `Bearer ${cfg.token}`;

    const targetUrl = `${server}/${topic}`;

    info(`[ntfy] → "${message}" (${topic})`, 'ntfy');

    return new Promise((resolve) => {
        try {
            const isHttps   = targetUrl.startsWith('https');
            const transport = isHttps ? https : http;
            const urlObj    = new URL(targetUrl);

            const reqOptions = {
                hostname: urlObj.hostname,
                port:     urlObj.port || (isHttps ? 443 : 80),
                path:     urlObj.pathname,
                method:   'POST',
                headers:  {
                    'Content-Type':   'text/plain; charset=utf-8',
                    'Content-Length': Buffer.byteLength(body, 'utf8'),
                    ...headers
                },
                // Ignorer les erreurs de certificat auto-signé si serveur local
                rejectUnauthorized: !cfg.allowSelfSigned
            };

            const req = transport.request(reqOptions, (res) => {
                let responseData = '';
                res.on('data', chunk => responseData += chunk);
                res.on('end', () => {
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        info(`[ntfy] ✅ Notification envoyée (${res.statusCode})`, 'ntfy');
                        resolve(true);
                    } else {
                        warn(`[ntfy] ⚠️ Réponse serveur: ${res.statusCode} — ${responseData}`);
                        resolve(false);
                    }
                });
            });

            req.on('error', (err) => {
                error(`[ntfy] Erreur réseau: ${err.message}`);
                resolve(false);
            });

            req.setTimeout(8000, () => {
                req.destroy();
                error('[ntfy] Timeout — serveur ntfy inaccessible');
                resolve(false);
            });

            req.write(body, 'utf8');
            req.end();

        } catch (err) {
            error(`[ntfy] Erreur: ${err.message}`);
            resolve(false);
        }
    });
}
