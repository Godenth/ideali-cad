// Mantém o Google Drive da pessoa ligado: guarda a chave de renovação cifrada e devolve só o acesso curto (cerca de 1 hora).
// Só a conta master, por enquanto. Corpo: { acao: 'liga', code } | { acao: 'renova' } | { acao: 'desliga' }
// Secrets: GOOGLE_CLIENT_SECRET (e GOOGLE_CLIENT_ID, se um dia mudar). A chave de renovação nunca sai daqui, nem na resposta nem no registro.
// Desligar só apaga a chave guardada: não cancela no Google, porque o mesmo cadastro é usado pelo Gmail do dono.
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { quemChama } from '../_shared/so-master.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const resp = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
const ID = Deno.env.get('GOOGLE_CLIENT_ID') || '951095868884-aadqkrcg9l8cfs60gioqibsfshfrvd0l.apps.googleusercontent.com'
const ESCOPO = 'https://www.googleapis.com/auth/drive.file'

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u))
const de64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const cofre = async (segredo: string) => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode('drive-ligar|' + segredo)), 'AES-GCM', false, ['encrypt', 'decrypt'])
// a conta entra na cifra: a chave de uma pessoa não abre na linha de outra
const alg = (iv: Uint8Array, uid: string) => ({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(uid) })
async function fecha(txt: string, segredo: string, uid: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  return b64(iv) + '.' + b64(new Uint8Array(await crypto.subtle.encrypt(alg(iv, uid), await cofre(segredo), new TextEncoder().encode(txt))))
}
async function abre(c: string, segredo: string, uid: string) {
  const [iv, d] = c.split('.')
  return new TextDecoder().decode(await crypto.subtle.decrypt(alg(de64(iv), uid), await cofre(segredo), de64(d)))
}
async function google(p: Record<string, string>, segredo: string) {
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: ID, client_secret: segredo, ...p }) })
  return { ok: r.ok, d: await r.json().catch(() => ({})) }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  try {
    const quem = await quemChama(req)
    if (!quem.ok) return resp({ error: quem.erro }, quem.status)
    if (quem.interno) return resp({ error: 'Só com uma pessoa logada' }, 403)
    const uid = quem.userId, segredo = (Deno.env.get('GOOGLE_CLIENT_SECRET') ?? '').trim()
    const body = await req.json().catch(() => ({})), acao = String(body?.acao ?? '')
    if (!['liga', 'renova', 'desliga'].includes(acao)) return resp({ error: 'Pedido inválido' }, 400)
    const T = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!).from('drive_chaves')
    if (!segredo) return resp({ ligado: false, pronto: false })
    const lin = await T().select('chave').eq('user_id', uid).maybeSingle()
    if (lin.error) { console.log('drive-ligar: tabela indisponível'); return resp({ ligado: false, pronto: false }) }

    if (acao === 'desliga') {
      const { error } = await T().delete().eq('user_id', uid)
      return error ? resp({ error: 'Não consegui desligar' }, 500) : resp({ ligado: false, pronto: true })
    }

    if (acao === 'liga') {
      const code = String(body?.code ?? '')
      if (!code || code.length > 1000) return resp({ error: 'Faltou o código do Google' }, 400)
      const { ok, d } = await google({ grant_type: 'authorization_code', code, redirect_uri: 'postmessage' }, segredo)
      if (!ok || !d.access_token) { console.log('drive-ligar: o Google recusou o código:', String(d.error ?? '').slice(0, 60)); return resp({ error: 'O Google não liberou o acesso', codigo: d.error === 'invalid_client' ? 'segredo' : 'recusou' }, 502) }
      if (!String(d.scope ?? '').split(' ').includes(ESCOPO)) return resp({ error: 'Faltou a permissão do Drive', codigo: 'escopo' }, 400)
      let guardou = false
      if (d.refresh_token) {
        const agora = new Date().toISOString(), { error } = await T().upsert({ user_id: uid, chave: await fecha(d.refresh_token, segredo, uid), criado_em: agora, usado_em: agora }, { onConflict: 'user_id' })
        guardou = !error
      }
      console.log('drive-ligar: ligou,', guardou ? 'permanente' : 'só por agora')
      return resp({ ligado: guardou, pronto: true, token: d.access_token, dura: +d.expires_in || 3600 })
    }

    if (!lin.data?.chave) return resp({ ligado: false, pronto: true })
    const chave = await abre(lin.data.chave, segredo, uid).catch(() => '')
    const { ok, d } = chave ? await google({ grant_type: 'refresh_token', refresh_token: chave }, segredo) : { ok: false, d: { error: 'invalid_grant' } as any }
    if (ok && d.access_token) {
      await T().update({ usado_em: new Date().toISOString() }).eq('user_id', uid)
      return resp({ ligado: true, pronto: true, token: d.access_token, dura: +d.expires_in || 3600 })
    }
    if (d.error === 'invalid_grant') { await T().delete().eq('user_id', uid).eq('chave', lin.data.chave); console.log('drive-ligar: a chave venceu ou foi cancelada'); return resp({ ligado: false, pronto: true, motivo: 'venceu' }) }
    console.log('drive-ligar: o Google não renovou:', String(d.error ?? '').slice(0, 60))
    return resp({ error: 'O Google não respondeu agora', codigo: d.error === 'invalid_client' ? 'segredo' : 'agora_nao' }, 502)
  } catch (_e) {
    return resp({ error: 'Erro interno' }, 500)
  }
})
