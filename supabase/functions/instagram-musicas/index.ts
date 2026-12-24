// Lista as músicas que a Meta libera para Reels publicados por programas (Instagram Audio API).
// Só leitura e só para a conta master. Corpo: { q?: string } ou { ids: string[] } (favoritas). Sem nada, as que estão em alta.
// A Meta manda dois tipos de prévia: download_url (arquivo de áudio, dá para tocar aqui) e
// on_platform_audio_preview_link (página do Instagram, só abre lá). Por isso vão em campos separados: u e pg.
// Só pede audio_type=music: sons originais de outras pessoas ficam de fora de propósito.
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { quemChama } from '../_shared/so-master.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const resp = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
const limpa = (x: any) => ({
  id: String(x.audio_id ?? x.id), t: String(x.title ?? 'Sem nome').slice(0, 80), a: String(x.display_artist ?? '').slice(0, 60),
  d: Math.round((+x.duration_in_ms || 0) / 1000), u: https(x.download_url), pg: https(x.on_platform_audio_preview_link),
  c: https(x.cover_artwork_thumbnail_uri) || https(x.cover_artwork_thumbnail_url), ads: x.is_ads_eligible === true,
})
const https = (u: unknown) => typeof u === 'string' && u.startsWith('https://') ? u : ''

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  try {
    const quem = await quemChama(req)
    if (!quem.ok) return resp({ error: quem.erro }, quem.status)
    const token = Deno.env.get('IG_ACCESS_TOKEN'), igUserId = Deno.env.get('IG_USER_ID')
    if (!token || !igUserId) return resp({ error: 'Instagram não configurado', codigo: 'sem_chave' }, 500)

    const body = await req.json().catch(() => ({}))
    const ids = Array.isArray(body?.ids) ? [...new Set(body.ids.map(String))].filter((x: any) => /^\d{1,40}$/.test(x)).slice(0, 20) : null
    if (ids) {
      const R = await Promise.all(ids.map((id) => fetch(`https://graph.facebook.com/v27.0/${id}?${new URLSearchParams({ user_id: igUserId, access_token: token })}`).then((r) => r.json()).catch(() => null)))
      const musicas = R.filter((x: any) => x && !x.error && (x.audio_id || x.id)).map(limpa)
      console.log('instagram-musicas: favoritas', musicas.length, 'de', ids.length)
      return resp({ ok: true, musicas })
    }
    const q = String(body?.q ?? '').trim().slice(0, 80)
    const p = new URLSearchParams({ audio_type: 'music', user_id: igUserId, access_token: token })
    if (q) p.set('search_query', q)
    const r = await fetch(`https://graph.facebook.com/v27.0/ig_audio?${p}`)
    const d = await r.json().catch(() => ({}))
    if (!r.ok || d.error) {
      const msg = String(d.error?.message ?? 'Erro na Meta').split(token).join('***')
      console.log('instagram-musicas: a Meta recusou', d.error?.code, d.error?.error_subcode ?? '', msg)
      return resp({ error: msg, codigo: d.error?.code ?? r.status }, 502)
    }
    const L = Array.isArray(d.audio) ? d.audio : Array.isArray(d.data) ? d.data : []
    const musicas = L.filter((x: any) => x?.audio_id && (!x.audio_type || String(x.audio_type).toLowerCase() === 'music')).slice(0, 25).map(limpa)
    console.log('instagram-musicas:', musicas.length, 'músicas,', musicas.filter((m: any) => m.u).length, 'com áudio,', musicas.filter((m: any) => m.pg).length, 'com página,', musicas.filter((m: any) => m.ads).length, 'podem em anúncio')
    return resp({ ok: true, musicas })
  } catch (_e) {
    return resp({ error: 'Erro interno' }, 500)
  }
})
