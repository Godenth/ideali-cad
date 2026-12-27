// Servidor e banco falsos para testar as Edge Functions sem internet.
type Linha = Record<string, any>
export const G: any = (globalThis as any).__T ??= { handler: null, db: {}, usuarios: {}, meta: null, chamouMeta: [], semColuna: false }
export function serve(h: (r: Request) => Promise<Response>) { G.handler = h }
class Q {
  f: ((r: Linha) => boolean)[] = []; op = 'select'; dados: any = null; um = false; conf = ''; cab = false; n = 1e9
  constructor(public t: string) {}
  select(_c?: string, o?: any) { if (o?.head) this.cab = true; return this }
  eq(c: string, v: any) { this.f.push((r) => r[c] === v); return this }
  lte(c: string, v: any) { this.f.push((r) => r[c] <= v); return this }
  gte(c: string, v: any) { this.f.push((r) => r[c] >= v); return this }
  overlaps(c: string, v: any[]) { this.f.push((r) => r[c].some((x: any) => v.includes(x))); return this }
  limit(n: number) { this.n = n; return this }
  single() { this.um = true; return this } maybeSingle() { this.um = true; return this }
  insert(d: any) { this.op = 'insert'; this.dados = d; return this }
  update(d: any) { this.op = 'update'; this.dados = d; return this }
  delete() { this.op = 'delete'; return this }
  upsert(d: any, o: any) { this.op = 'upsert'; this.dados = d; this.conf = o.onConflict; return this }
  roda() {
    const T: Linha[] = G.db[this.t]
    if (!T) return { data: null, count: null, error: { message: `relation "${this.t}" does not exist` } }
    const sel = () => T.filter((r) => this.f.every((f) => f(r))).slice(0, this.n)
    if (this.op === 'insert') {
      if (G.semColuna && 'campanha' in this.dados) return { data: null, error: { message: "Could not find the 'campanha' column" } }
      for (const d of [].concat(this.dados) as Linha[]) T.push({ ...d }); return { data: null, error: null }
    }
    if (this.op === 'update') { sel().forEach((r) => Object.assign(r, this.dados)); return { data: null, error: null } }
    if (this.op === 'delete') { const s = new Set(sel()); G.db[this.t] = T.filter((r) => !s.has(r)); return { data: null, error: null } }
    if (this.op === 'upsert') {
      const ks = this.conf.split(',')
      for (const d of [].concat(this.dados) as Linha[]) {
        const ex = T.find((r) => ks.every((k) => r[k] === d[k]))
        ex ? Object.assign(ex, d) : T.push({ ...d })
      }
      return { data: null, error: null }
    }
    const s = sel()
    if (this.cab) return { data: null, count: s.length, error: null }
    return { data: this.um ? s[0] ?? null : s, count: s.length, error: null }
  }
  then(a: any, b: any) { return Promise.resolve(this.roda()).then(a, b) }
}
export function createClient(_u: string, _k: string, o?: any) {
  const tk = String(o?.global?.headers?.Authorization ?? '').replace('Bearer ', '')
  return {
    from: (t: string) => new Q(t),
    auth: { getUser: (x?: string) => { const u = G.usuarios[x ?? tk]; return Promise.resolve(u ? { data: { user: { id: u.id } }, error: null } : { data: { user: null }, error: { message: 'x' } }) } },
    rpc: (n: string, p?: any) => G.rpc?.[n] ? Promise.resolve(G.rpc[n](p)) : Promise.resolve({ data: n === 'sou_admin' ? !!G.usuarios[tk]?.admin : null, error: null }),
  }
}
