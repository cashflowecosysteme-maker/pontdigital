import {handleDirectoryPublic} from './directory-public.js';
// ============================================================================
// PONT DIGITAL — SITE PUBLIC WORKER (/pontdigital)
// Domaine : pontdigital.nyxia.top
// ============================================================================

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Autoriser les requêtes directes depuis publication-web.com (CORS)
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // Repertoire public : consultation seule, aucun secret Google transmis
    if (path.startsWith('/api/public/') || /^\/entreprise\/\d+$/.test(path)) {
      return handleDirectoryPublic(request, env);
    }

    // 2. Conversation vivante avec NyXia (bulle bas à droite)
    if (path === '/api/nyxia/chat' && request.method === 'POST') {
      try {
        const body = await request.json();
        const messages = Array.isArray(body.messages) ? body.messages.slice(-8) : [];
        const fallback =
          "Les Pages Jaunes sont révolues et un site web isolé reste invisible : aujourd'hui, tes futurs clients demandent directement à Google et à l'IA qui appeler dans leur ville. Si ta fiche Google est négligée, c'est ton compétiteur qui décroche l'appel. Réserve ton Café Clarté gratuit avec notre équipe pour faire le point sur ta visibilité locale !";

        if (!env.OPENROUTER_API_KEY) {
          return json({ ok: true, reply: fallback });
        }

        const model = env.OPENROUTER_MODEL || 'google/gemini-2.5-flash';
        const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://pontdigital.nyxia.top',
            'X-Title': 'Pont Digital - NyXia Concierge'
          },
          body: JSON.stringify({
            model,
            temperature: 0.65,
            max_tokens: 260,
            messages: [
              {
                role: 'system',
                content:
                  "Tu es NyXia, l'intelligence complice et stratégique de l'agence québécoise Pont Digital - Publication Web. Tu tutoies toujours ton interlocuteur ('tu', 'ton', 'ta') avec chaleur, perspicacité, naturel et professionnalisme.\n" +
                  "Ta mission auprès des entrepreneurs et commerçants qui visitent le site :\n" +
                  "1. Leur faire réaliser avec des mots simples et sans jargon que les Pages Jaunes sont révolues, qu'un site web isolé sans vie est désuet, et qu'une fiche Google Business Profile négligée offre littéralement leurs clients sur un plateau à leurs compétiteurs.\n" +
                  "2. Expliquer la différence entre Facebook (où l'on interrompt les gens) et Google + l'IA (SEO et GEO, où le client cherche déjà une solution avec l'intention d'acheter immédiatement).\n" +
                  "3. Présenter la force clé en main de Pont Digital : gestion complète Google Business, publireportage interactif mensuel dans la revue Heyzine avec Google Maps et formulaire intégré, Jumelle IA et vidéos SEO locales sans tournage, diffusion devant plus de 88 000 contacts (30k Entrepreneurs Québec + 33k CashFlow + 25k LinkedIn), et équipe qui remplit leur agenda.\n" +
                  "4. Ne jamais donner de tarifs ni inventer de prix : explique que chaque entreprise a une réalité propre et invite naturellement à réserver un Café Clarté gratuit avec l'équipe.\n" +
                  "Style : français québécois naturel, chaleureux et percutant (jamais de vouvoiement), réponses courtes de 3 à 5 phrases maximum."
              },
              ...messages
            ]
          })
        });

        const data = await res.json();
        const reply = data.choices?.[0]?.message?.content?.trim() || fallback;
        return json({ ok: true, reply });
      } catch (_) {
        return json({
          ok: true,
          reply: "Je rencontre un petit nuage cosmique à l'instant, mais notre équipe est prête à analyser ta visibilité Google en direct lors d'un Café Clarté gratuit !"
        });
      }
    }

    // 3. Favicon
    if (path === '/favicon.ico') {
      return Response.redirect(`${url.origin}/images/FavIcon.png`, 302);
    }

    // 3b. Fichier d'indexation IA (/llms.txt)
    if (path === '/llms.txt') {
      if (env.ASSETS) {
        const llmsPrimary = new URL(request.url);
        llmsPrimary.pathname = '/llms.txt';
        let assetRes = await env.ASSETS.fetch(new Request(llmsPrimary.toString(), request));
        if (assetRes.status !== 404) {
          return new Response(assetRes.body, {
            status: 200,
            headers: {
              'Content-Type': 'text/plain; charset=utf-8',
              ...CORS_HEADERS
            }
          });
        }

        const llmsPrefixed = new URL(request.url);
        llmsPrefixed.pathname = '/pontdigital/llms.txt';
        assetRes = await env.ASSETS.fetch(new Request(llmsPrefixed.toString(), request));
        if (assetRes.status !== 404) {
          return new Response(assetRes.body, {
            status: 200,
            headers: {
              'Content-Type': 'text/plain; charset=utf-8',
              ...CORS_HEADERS
            }
          });
        }
      }
    }

    // 4. Servir index.html et les assets (/css, /js, /images)
    if (env.ASSETS) {
      const targetPath = (path === '/' || path === '') ? '/index.html' : path;
      const primaryUrl = new URL(request.url);
      primaryUrl.pathname = targetPath;

      let assetRes = await env.ASSETS.fetch(new Request(primaryUrl.toString(), request));
      if (assetRes.status !== 404) return assetRes;

      const prefixedUrl = new URL(request.url);
      prefixedUrl.pathname = `/pontdigital${targetPath}`;
      assetRes = await env.ASSETS.fetch(new Request(prefixedUrl.toString(), request));
      if (assetRes.status !== 404) return assetRes;
    }

    return new Response('Page introuvable (vérifie que index.html est bien dans /pontdigital)', { status: 404 });
  }
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS
    }
  });
}
