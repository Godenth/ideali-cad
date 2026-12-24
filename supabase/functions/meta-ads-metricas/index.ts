// Meta Ads → tabela meta_ads_diario. SÓ LEITURA: nunca cria, pausa ou muda anúncio.
// Chamadas aceitas: cron (x-cron-secret = METRICAS_CRON_SECRET) ou conta master.
// Secrets: META_ADS_TOKEN (permissão ads_read) e META_AD_ACCOUNT_ID.
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { quemChama } from '../_shared/so-master.ts'

const BASE = 'https://graph.facebook.com/v27.0'
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const resp = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

// data no fuso de São Paulo, n dias atrás
const dia = (n: number) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(Date.now() - n * 864e5))
const int = (v: unknown) => (v === undefined || v === null || v === '' ? 0 : Math.round(Number(v)) || 0)

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  try {
    const cron = Deno.env.get('METRICAS_CRON_SECRET') || ''
    let clienteId: string | null = null
    if (cron && req.headers.get('x-cron-secret') === cron) {
      clienteId = Deno.env.get('IG_OWNER_ID') || null
    } else {
      const quem = await quemChama(req)
      if (!quem.ok) return resp(quem.status, { error: quem.erro })
      clienteId = quem.interno ? Deno.env.get('IG_OWNER_ID') || null : quem.userId
    }
    if (!clienteId) return resp(500, { error: 'IG_OWNER_ID não configurado' })

    const token = Deno.env.get('META_ADS_TOKEN') || ''
    const conta = (Deno.env.get('META_AD_ACCOUNT_ID') || '').replace(/\D/g, '')
    if (!token || !conta) return resp(409, { error: 'Falta ligar a conta de anúncios', codigo: 'sem_secret' })

    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

    // primeira carga: 90 dias. Depois refaz os últimos 7 (a Meta corrige números recentes).
    const { count, error: eCount } = await sb.from('meta_ads_diario')
      .select('id', { count: 'exact', head: true }).eq('cliente_id', clienteId).eq('conta_id', conta)
    if (eCount) return resp(500, { error: 'Falta rodar a migração 109', codigo: 'sem_tabela' })
    const dias = count ? 7 : 90

    const base = new URLSearchParams({
      level: 'campaign',
      time_increment: '1',
      time_range: JSON.stringify({ since: dia(dias - 1), until: dia(0) }),
      fields: 'campaign_id,campaign_name,spend,impressions,clicks,inline_link_clicks,account_currency',
      limit: '200',
      access_token: token,
    })

    const linhas: Record<string, unknown>[] = []
    let depois = ''
    for (let pg = 0; pg < 100; pg++) {
      const q = new URLSearchParams(base)
      if (depois) q.set('after', depois)
      const r = await fetch(`${BASE}/act_${conta}/insights?${q}`)
      const j = await r.json().catch(() => ({}))
      if (!r.ok) {
        const codigo = j?.error?.code ?? null
        const detalhe = String(j?.error?.message || '').split(token).join('***').slice(0, 300)
        console.log(`meta-ads: status=${r.status} codigo=${codigo} ${detalhe}`)
        return resp(502, { error: 'A Meta recusou a leitura dos anúncios', codigo, detalhe })
      }
      for (const x of j.data ?? []) {
        linhas.push({
          cliente_id: clienteId, conta_id: conta, campanha_id: String(x.campaign_id),
          campanha_nome: String(x.campaign_name || '').slice(0, 200), data: x.date_start,
          moeda: x.account_currency || 'BRL', gasto: Number(x.spend || 0),
          impressoes: int(x.impressions), cliques: int(x.clicks), cliques_link: int(x.inline_link_clicks),
          coletado_em: new Date().toISOString(),
        })
      }
      depois = j?.paging?.next ? j?.paging?.cursors?.after || '' : ''
      if (!depois) break
    }

    // só grava depois de ler tudo: uma falha no meio não deixa dado pela metade
    for (let i = 0; i < linhas.length; i += 500) {
      const { error } = await sb.from('meta_ads_diario')
        .upsert(linhas.slice(i, i + 500), { onConflict: 'cliente_id,campanha_id,data' })
      if (error) return resp(500, { error: 'Não consegui gravar os números', detalhe: error.message })
    }
    console.log(`meta-ads ok: dias=${dias} linhas=${linhas.length}`)
    return resp(200, { ok: true, dias, linhas: linhas.length })
  } catch (e) {
    console.log(`meta-ads erro: ${(e as Error)?.name}`)
    return resp(500, { error: 'Erro interno' })
  }
})
