// Banco e armazenamento falsos do teste excluir-conta. A listagem imita o Supabase: por pasta, de 100 em 100, subpasta vem com id nulo.
const G: any = (globalThis as any).__X
export class AwsClient {}
// consulta falsa que filtra de verdade as linhas de G.db
const cons = (t: string) => {
  const f: ((r: any) => boolean)[] = [], q: any = {
    select: () => q, eq: (c: string, v: any) => (f.push((r) => r[c] === v), q), in: (c: string, v: any[]) => (f.push((r) => v.includes(r[c])), q), not: (c: string) => (f.push((r) => r[c] != null), q),
    then: (a: any, b: any) => { const d = (G.db?.[t] ?? []).filter((r: any) => f.every((x) => x(r))); return Promise.resolve(G.falha === t ? { data: null, count: null, error: {} } : { data: d, count: d.length, error: null }).then(a, b) },
  }
  return q
}
// no conjunto G.arq o nome é pasta/caminho; 'marketing' vai sem o nome da pasta
const balde = (b: string) => b !== 'marketing' ? {
  list: (p: string) => { const L = [...(G.outros ?? [])].filter((a: any) => a.startsWith(b + ':' + p + '/')); return Promise.resolve({ data: L.map((a: any) => ({ name: a.slice((b + ':' + p + '/').length), id: 'i' })), error: null }) },
  remove: (L: string[]) => { L.forEach((x) => G.outros.delete(b + ':' + x)); return Promise.resolve({ error: null }) },
} : {
  list: (p: string, o: any) => {
    if (G.falha === 'list') return Promise.resolve({ data: null, error: {} })
    const m = new Map<string, any>()
    for (const a of G.arq) if (a.startsWith(p + '/')) { const [x, ...r] = a.slice(p.length + 1).split('/'); m.set(x, { name: x, id: r.length ? null : 'i' }) }
    return Promise.resolve({ data: [...m.values()].slice(o.offset, o.offset + o.limit), error: null })
  },
  remove: (L: string[]) => { if (G.falha === 'remove') return Promise.resolve({ error: {} }); L.forEach((x) => G.arq.delete(x)); return Promise.resolve({ error: null }) },
}
export const createClient = () => ({ from: cons, storage: { from: balde }, auth: { getUser: () => Promise.resolve({ data: { user: G.user }, error: null }), admin: { deleteUser: (i: string) => { G.apagou = i; return Promise.resolve({ error: null }) } } } })
