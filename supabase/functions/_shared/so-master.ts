// Trava das funções que usam as contas do dono (Instagram e anúncios).
// Só passa: (a) chamada interna com a service role; (b) usuário logado que é admin (sou_admin).
// O cron é conferido em cada função, pelo próprio secret.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

export type Quem =
  | { ok: true; interno: true; userId: null }
  | { ok: true; interno: false; userId: string }
  | { ok: false; status: 401 | 403; erro: string }

export async function quemChama(req: Request): Promise<Quem> {
  const auth = req.headers.get('authorization') ?? ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : ''
  if (!token) return { ok: false, status: 401, erro: 'Não autenticado' }

  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  if (service && token === service) return { ok: true, interno: true, userId: null }

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const { data, error } = await sb.auth.getUser(token)
  if (error || !data?.user) return { ok: false, status: 401, erro: 'Não autenticado' }
  const adm = await sb.rpc('sou_admin')
  if (adm.error || adm.data !== true) return { ok: false, status: 403, erro: 'Só para a conta master' }
  return { ok: true, interno: false, userId: data.user.id }
}
