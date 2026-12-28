// Rodar: deno run -A --import-map tests/funcoes/mapa-excluir.json tests/funcoes/excluir-conta.teste.ts
const G: any = (globalThis as any).__X = { arq: new Set<string>(), apagou: '', falha: '', user: { id: 'u1' } }
let h: any; (Deno as any).serve = (f: any) => { h = f }
for (const k of ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY']) Deno.env.set(k, 'x')
await import('../../supabase/functions/excluir-conta/index.ts')
let n = 0, f = 0; const ok = (c: boolean, t: string) => { n++; if (!c) f++; console.log((c ? 'ok   ' : 'FALHOU ') + t) }
const chama = async (b: unknown = { confirmacao: 'EXCLUIR' }) => (await h(new Request('https://x/', { method: 'POST', headers: { Authorization: 'Bearer t' }, body: JSON.stringify(b) }))).status
const enche = () => { G.apagou = ''; G.arq = new Set(['u2/posts/a/0.jpg', 'u10/x.jpg']); for (let i = 0; i < 250; i++) G.arq.add(`u1/posts/p1/${i}.jpg`); for (let i = 0; i < 130; i++) G.arq.add(`u1/posts/q${i}/0.mp4`); G.arq.add('u1/solto.png') }
enche(); ok(await chama({}) === 400 && G.arq.size === 383, 'sem confirmar não apaga nada')
G.user = null; ok(await chama() === 401 && G.arq.size === 383, 'sem login não apaga nada'); G.user = { id: 'u1' }
ok(await chama() === 200 && G.apagou === 'u1' && [...G.arq].sort().join() === 'u10/x.jpg,u2/posts/a/0.jpg', 'apaga os 381 arquivos dos posts da pessoa e nenhum de outra')
enche(); G.falha = 'list'; ok(await chama() === 502 && !G.apagou, 'se não ler a pasta, não exclui a conta pela metade')
enche(); G.falha = 'remove'; ok(await chama() === 502 && !G.apagou, 'se não apagar os arquivos, não exclui a conta')
G.falha = ''; G.arq = new Set(); ok(await chama() === 200 && G.apagou === 'u1', 'quem nunca usou o Marketing exclui normalmente')
const so = ['comprovantes', 'pedido-img', 'odonto-fotos', 'odonto-portfolio', 'odonto-empresa'], junto = ['odonto-casos', 'odonto-fin', 'odonto-ped', 'odonto-chat', 'odonto-teste']
G.outros = new Set([...so, ...junto].flatMap((b) => [`${b}:u1/a.pdf`, `${b}:u2/a.pdf`])); ok(await chama() === 200 && so.every((b) => !G.outros.has(`${b}:u1/a.pdf`)), 'apaga as pastas que são só da pessoa')
ok(junto.every((b) => G.outros.has(`${b}:u1/a.pdf`)), 'não toca nas pastas compartilhadas'); ok([...so, ...junto].every((b) => G.outros.has(`${b}:u2/a.pdf`)), 'não toca em nada de outra conta')
// trava: conta ligada a outra empresa ou pessoa
const E = { odo_empresas: [{ id: 'lab1', user_id: 'u1' }, { id: 'lab2', user_id: 'u2' }] }
const casos: [string, any, number][] = [
  ['clínica com laboratório aceito', { odo_lab_vinculos: [{ user_id: 'u1', lab_id: 'lab2', status: 'aceito' }] }, 409],
  ['laboratório com clínica aceita', { odo_lab_vinculos: [{ user_id: 'u2', lab_id: 'lab1', status: 'aceito' }] }, 409],
  ['laboratório que recebeu pedido, mesmo sem ligação hoje', { odo_ped_env: [{ user_id: 'u2', lab_id: 'lab1', status: 'aceito' }] }, 409],
  ['clínica que enviou pedido', { odo_ped_env: [{ user_id: 'u1', lab_id: 'lab2', status: 'enviado' }] }, 409],
  ['quem escreveu na conversa do pedido', { odo_ped_msgs: [{ autor: 'u1' }] }, 409],
  ['dono com equipe ativa', { odo_membros: [{ dono_id: 'u1', user_id: 'u3', ativo: true }] }, 409],
  ['dono com parceiro ativo', { odo_parceiros: [{ dono_id: 'u1', parceiro_id: 'u3', ativo: true }] }, 409],
  ['convite recusado, rascunho e convite sem resposta não travam', { odo_lab_vinculos: [{ user_id: 'u1', lab_id: 'lab2', status: 'recusado' }], odo_ped_env: [{ user_id: 'u1', lab_id: 'lab2', status: 'enviando' }], odo_parceiros: [{ dono_id: 'u1', parceiro_id: null, ativo: true }] }, 200],
  ['ligação só de outras contas não trava', { odo_lab_vinculos: [{ user_id: 'u3', lab_id: 'lab2', status: 'aceito' }], odo_ped_msgs: [{ autor: 'u2' }] }, 200],
]
for (const [t, db, s] of casos) { enche(); G.db = { ...E, ...db }; const r = await chama(); ok(r === s && (s === 409 ? !G.apagou && G.arq.size === 383 : G.apagou === 'u1'), `${t}: ${s === 409 ? 'trava e não apaga nada' : 'exclui'}`) }
for (const t of ['odo_empresas', 'odo_ped_msgs']) { enche(); G.db = E; G.falha = t; ok(await chama() === 502 && !G.apagou && G.arq.size === 383, `sem conseguir ler ${t}: não apaga nada`) }
G.falha = ''
console.log(`\n${n} testes, ${f} falharam`); Deno.exit(f ? 1 : 0)
