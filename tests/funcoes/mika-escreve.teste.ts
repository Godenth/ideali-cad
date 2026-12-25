// Rodar: deno run -A --import-map tests/funcoes/mapa.json tests/funcoes/mika-escreve.teste.ts
import { G } from './falso.ts'
for (const [k, v] of Object.entries({ SUPABASE_URL: 'https://x', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'chave-servico', ANTHROPIC_API_KEY: 'SEGREDO-IA' })) Deno.env.set(k, v)
let falhas = 0, n = 0; const ok = (c: boolean, t: string) => { n++; console.log((c ? 'ok   ' : 'FALHOU ') + t); if (!c) falhas++ }
const logs: string[] = [], log0 = console.log; let ped: any[] = [], responde: (b: any) => Response
globalThis.fetch = ((u: any, o: any) => { const b = JSON.parse(o.body); ped.push({ u: String(u), h: o.headers, b }); return Promise.resolve(responde(b)) }) as any
G.usuarios = { 'tk-master': { id: 'dono', admin: true }, 'tk-comum': { id: 'outro', admin: false } }
let reserva = true, soma: any[] = [], semTabela = false
G.rpc = { mika_ia_reserva: () => semTabela ? { data: null, error: { message: 'no function' } } : { data: reserva, error: null }, mika_ia_soma: (p: any) => { soma.push(p); return { data: 0.12, error: null } } }
const { alerta, acha } = await import('../../supabase/functions/mika-escreve/index.ts'); const h = G.handler
const chama = async (b: unknown, tk = 'tk-master') => {
  ped = []; soma = []; logs.length = 0; console.log = (...a) => { logs.push(a.join(' ')) }
  const r: Response = await h(new Request('https://x/f', { method: 'POST', headers: tk ? { Authorization: 'Bearer ' + tk } : {}, body: JSON.stringify(b) })); console.log = log0
  const t = await r.text(); return { s: r.status, d: JSON.parse(t), t }
}
const cl = (o: unknown, stop = 'end_turn') => new Response(JSON.stringify({ stop_reason: stop, usage: { input_tokens: 1000, output_tokens: 2000 }, content: [{ type: 'text', text: JSON.stringify(o) }] }))
const P = (x = {}) => ({ etiqueta: 'Protocolo', frase: 'Do escaneamento ao desenho', apoio: 'Passo a passo', slides: [{ titulo: 'A', texto: 'a' }, { titulo: 'B', texto: 'b' }, { titulo: 'C', texto: 'c' }], legenda: 'Texto da legenda.', hashtags: ['#CADCAM', 'prótese dentária', 'a'], ...x })
const ex = 'Vídeos meus desenhando protocolo no exocad, para dentistas. Tom leve.', it = (x = {}) => ({ tema: 'Desenho', ex, pasta: 'Protocolos', nota: '', formato: 'carrossel', ...x })
const criar = (itens: unknown[], x = {}) => ({ acao: 'criar', marca: 'Lab', itens, evitar: ['Frase velha'], ...x })
responde = () => cl({ posts: [P()] })
for (const [q, tk, s] of [['sem login', '', 401], ['chave pública', 'anon', 401], ['usuário comum', 'tk-comum', 403], ['chamada interna', 'chave-servico', 403]] as const) { const r = await chama(criar([it()]), tk); ok(r.s === s && !ped.length, `${q}: recebe ${s} e a IA não é chamada`) }
let r = await chama(criar([it()])); const m = JSON.stringify(ped[0].b)
ok(r.s === 200 && r.d.posts[0].frase === 'Do escaneamento ao desenho' && r.d.posts[0].slides.length === 3, 'cria o post do carrossel')
ok(m.includes(ex) && m.includes('Protocolos') && m.includes('Frase velha'), 'a IA recebe a explicação, a pasta e o que não pode repetir')
ok(r.d.posts[0].hashtags === '#cadcam #protesedentaria', 'hashtags limpas'); ok(soma[0].p_usd === 0.022 && soma[0].p_user === 'dono', 'soma o gasto do mês')
ok(!r.t.includes('SEGREDO') && !logs.join().includes('SEGREDO'), 'a chave não aparece na resposta nem no registro')
ok(!('temperature' in ped[0].b) && ped[0].b.output_config.format.type === 'json_schema', 'pedido no formato atual da API')
r = await chama(criar([it({ img: '/9j/AAAA', formato: 'post' })])); ok(ped[0].b.messages[0].content.some((c: any) => c.type === 'image') && r.d.posts[0].slides.length === 0, 'olha a foto; post único vem sem slides')
r = await chama(criar([it({ img: 'data:text/html,x' })])); ok(!ped[0].b.messages[0].content.some((c: any) => c.type === 'image'), 'arquivo que não é foto é ignorado')
r = await chama(criar([it({ ex: '' })])); ok(r.d.codigo === 'sem_explicacao' && !ped.length, 'sem explicação não cria')
r = await chama(criar([it(), it(), it(), it(), it()])); ok(r.s === 400 && !ped.length, 'mais de 4 por vez é recusado')
r = await chama(criar([it(), it()])); ok(r.d.codigo === 'resposta_ruim', 'IA devolveu posts a menos: avisa')
responde = () => cl({ posts: [P({ legenda: 'Entrego em 5 dias por R$ 200, garantido' })] }); r = await chama(criar([it()])); ok(r.d.posts[0].alerta === 'fala de preço', 'preço inventado vira alerta')
ok(alerta('entrego em 5 dias', 'x') === 'fala de prazo ou tempo' && alerta('entrego em 5 dias', 'Entrego em 5 dias úteis') === '' && alerta('são 3 passos', 'x') === '' && alerta('garantimos o encaixe', 'x') === 'faz uma promessa' && alerta('100% digital', 'trabalho 100% digital') === '', 'alerta só para o que não está na explicação')
responde = () => cl({ entendi: 'Vou mostrar protocolos.', falta: '' }); r = await chama({ acao: 'entendi', tema: 'Desenho', ex, pastas: ['Protocolos'] }); ok(r.d.entendi === 'Vou mostrar protocolos.', 'responde o que entendeu')
responde = () => cl({}, 'refusal'); r = await chama({ acao: 'entendi', tema: 'x', ex }); ok(r.s === 502 && r.d.codigo === 'recusou' && soma.length === 1, 'recusa: avisa e conta o gasto')
for (const [st, tp, c] of [[401, 'authentication_error', 'chave_ruim'], [400, 'billing_error', 'sem_credito'], [529, 'overloaded_error', 'ocupada']] as const) { responde = () => new Response(JSON.stringify({ error: { type: tp, message: 'SEGREDO-IA' } }), { status: st }); r = await chama({ acao: 'entendi', ex }); ok(r.d.codigo === c && !r.t.includes('SEGREDO') && !logs.join().includes('SEGREDO'), `erro ${st} vira "${c}"`) }
reserva = false; r = await chama(criar([it()])); ok(r.s === 429 && r.d.codigo === 'limite' && !ped.length, 'limite do mês: não chama a IA'); reserva = true
semTabela = true; r = await chama(criar([it()])); ok(r.d.codigo === 'sem_tabela' && !ped.length, 'sem a 110 no banco: não chama a IA'); semTabela = false
Deno.env.delete('ANTHROPIC_API_KEY'); r = await chama(criar([it()])); ok(r.s === 503 && r.d.codigo === 'sem_ia', 'sem chave nenhuma: diz que falta a IA')
Deno.env.set('CF_AI_TOKEN', 'cf'); Deno.env.set('CF_ACCOUNT_ID', 'c'); responde = () => new Response(JSON.stringify({ result: { response: 'Claro!\n```json\n' + JSON.stringify({ posts: [P()] }) + '\n```' } }))
r = await chama(criar([it({ img: '/9j/AAAA' })])); ok(r.s === 200 && r.d.uso.ia === 'gratis' && ped[0].u.includes('cloudflare') && !JSON.stringify(ped[0].b).includes('/9j/'), 'sem a chave paga usa a gratuita, sem mandar foto')
const cf = (o: unknown, st = 200) => new Response(JSON.stringify(o), { status: st }), E = { acao: 'entendi', tema: 'Desenho', ex }, EN = { entendi: 'Vou mostrar unitários.', falta: '' }
for (const [q, o] of [['objeto pronto', { result: { response: EN } }], ['texto', { result: { response: JSON.stringify(EN) } }], ['formato "choices"', { result: { choices: [{ message: { content: 'ok ' + JSON.stringify(EN) } }] } }], ['embrulhado em properties', { result: { response: { type: 'object', properties: EN } } }]] as const) { responde = () => cf(o); r = await chama(E); ok(r.s === 200 && r.d.entendi === EN.entendi, 'IA gratuita: entende resposta em ' + q) }
responde = (b) => b.reasoning_effort ? cf({}, 400) : b.response_format ? cf({ errors: [{ message: "JSON Mode couldn't be met" }] }, 400) : cf({ result: { response: JSON.stringify(EN) } }); r = await chama(E); ok(r.s === 200 && ped.length === 3 && /gpt-oss-120b/.test(ped[0].u) && /llama-3.3/.test(ped[2].u), 'IA gratuita: começa na mais forte e tem duas reservas')
responde = () => cf({ result: { response: { type: 'object', properties: { entendi: { type: 'string', description: 'segredo do texto' } } } } }); r = await chama(E); ok(r.d.codigo === 'resposta_ruim' && ped.length === 3 && !logs.join().includes('segredo do texto'), 'IA gratuita copiou o modelo: não passa e o registro não guarda texto')
responde = () => cf({}, 401); r = await chama(E); ok(r.d.codigo === 'chave_ruim' && ped.length === 1, 'IA gratuita: chave recusada não insiste'); ok(acha({ result: { response: [P()] } }, 'posts') !== null, 'lista solta de posts também serve')
const RV = { etiqueta: 'Unitário', abertura: '"Mais um caso no computador"', linhas: ['1. Tudo começa pela forma', '- Cada contato conferido', 'Ajuste fino antes da peça'], final: 'Manda o seu caso', legenda: 'Legenda.', hashtags: ['CadCam'] }, VD = { acao: 'video', tema: 'Desenho', ex, pasta: 'Unitários', dur: 40, quadros: ['/9j/AAAA', '/9j/BBBB', '<script>'] }
responde = () => cf({ result: { response: RV } }); r = await chama(VD); ok(r.s === 200 && r.d.video.abertura === 'Mais um caso no computador' && r.d.video.linhas[0] === 'Tudo começa pela forma' && r.d.video.linhas[1] === 'Cada contato conferido', 'roteiro de vídeo: vem limpo'); ok(/scout/.test(ped[0].u) && ped[0].b.messages[1].content.filter((c: any) => c.type === 'image_url').length === 2, 'a IA gratuita olha as imagens do vídeo')
responde = (b) => Array.isArray(b.messages[1].content) ? cf({}, 400) : cf({ result: { response: JSON.stringify(RV) } }); r = await chama(VD); ok(r.s === 200 && ped.length === 2 && !JSON.stringify(ped[1].b).includes('/9j/'), 'se a que olha falhar, escreve só pela explicação')
r = await chama({ ...VD, ex: '' }); ok(r.d.codigo === 'sem_explicacao' && !ped.length, 'vídeo sem explicação não chama a IA'); r = await chama(VD, 'tk-comum'); ok(r.s === 403 && !ped.length, 'vídeo: usuário comum é barrado')
const { generica, parecida } = await import('../../supabase/functions/mika-escreve/index.ts'), PT = 'Barra por dentro, dentes por fora. A barra fica dentro da prótese e dá estrutura.', CS = 'protocolu superior com barra para fresar em zirconia'
ok(['Desenho no computador', 'Vídeo de desenho', 'Desenhando com precisão', 'Este vídeo mostra um protocolo', 'Cada detalhe importa'].every((f) => generica(f, PT + CS)) && ['A barra some dentro do protocolo', 'Protocolo superior em zircônia'].every((f) => !generica(f, PT + CS)), 'reconhece frase genérica'); ok(parecida('A barra fica por dentro', 'Por dentro fica a barra') && !parecida('A barra fica por dentro', 'A gengiva também é desenhada'), 'reconhece frase repetida')
const IP = it({ formato: 'post', caso: CS, ponto: PT, sub: 'Protocolos' }); let vez = 0; responde = () => cf({ result: { response: { posts: [P({ frase: vez++ ? 'A barra some dentro do protocolo' : 'Desenho no computador' })] } } }); r = await chama(criar([IP])); ok(r.d.posts[0].frase === 'A barra some dentro do protocolo' && !r.d.posts[0].fraca && ped.length === 2 && JSON.stringify(ped[1].b).includes('genérico ou repetido') && JSON.stringify(ped[0].b).includes('<ponto>'), 'veio genérico: pede de novo e usa o melhor')
responde = () => cf({ result: { response: { posts: [P({ frase: 'Desenho no computador' })] } } }); r = await chama(criar([IP])); ok(r.d.posts[0].fraca === true && ped.length === 2, 'continuou genérico: avisa a tela, sem insistir mais'); r = await chama(criar([it({ formato: 'post' })])); ok(ped.length === 1 && !r.d.posts[0].fraca, 'pedido antigo, sem ponto, continua igual')
console.log(`\n${n - falhas} passaram, ${falhas} falharam`); Deno.exit(falhas ? 1 : 0)
