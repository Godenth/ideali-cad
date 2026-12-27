# Robôs da Rede (Ideali Odonto)

20 contas inventadas usam a Rede pelo app verdadeiro desta pasta, num **banco de teste** que fica no computador (`dados/`).
O navegador dos robôs não tem saída para a internet: nada chega ao banco real nem aos clientes. Não gasta crédito de IA.

- `1-instalar.bat`: instala (uma vez) e roda os testes completos.
- `2-ligar-todo-dia.bat` / `3-desligar.bat`: liga e desliga o uso diário, às 10h20.
- `rodar-dia.bat` (o que roda às 10h20): baixa a versão mais nova do main; se mudou, roda os testes completos; depois faz o dia de uso. O resultado fica em `relatorios/ultimo.txt`. Usar numa pasta só dos robôs, no ramo main.
- `4-ver-os-robos.bat`: a Rede ao vivo. Mostra os 20 robôs trabalhando, a lista do que está acontecendo e deixa entrar na conta de qualquer um. Usa a mesma história do dia a dia; se estiver aberta às 10h20, a rodada daquele dia é pulada.
- `node rede.js testes`: roteiro completo, com banco zerado. Rodar antes de publicar mudança na Rede.
- `node rede.js dia` ou `node rede.js dia 7`: um dia de uso, ou vários seguidos.
- `node limpar.js`: apaga o banco de teste e os relatórios.

Resultado em `relatorios/`: um `relatorio.html` por rodada e o `historico.csv`.
Contas em `contas.js`: 8 empresas, 10 profissionais, 1 funcionária, 1 master. E-mails `example.com` e telefones inventados.

Limites: o login é imitado (não testa o e-mail de verdade nem as configurações do Supabase); as migrations 095 e 096 (marketing) não rodam do zero e ficam de fora; arquivos e fotos não são testados; a Rede não tem conversa por mensagem, então os robôs param no contato aceito.
O cadastro é preenchido de uma vez, sem clicar pergunta por pergunta. A vaga confidencial é gravada pela função do app, porque a opção está escondida na tela.

## Robôs no Ideali de verdade (só a master vê)

Precisa da atualização 114. `5-preparar-robos-no-ideali.bat` sorteia as senhas (ficam em `dados/`, fora do GitHub) e cria o `dados/robos-no-ideali.sql`, que o dono roda no Supabase. `6-ligar-robos-no-ideali.bat` põe os robôs para trabalhar enquanto a janela estiver aberta. Prova do isolamento: `node real.teste.js`.
Apagar todos: `delete from auth.users where id in (select user_id from public.odo_robos);`

### Até 200 robôs
`node real-mais.js` cria o `dados/robos-ate-200.sql` (mais 181 contas, de `contas-mais.js`: pessoa física de todos os cargos, donos de empresa e donos que também procuram trabalho). Rodar uma vez no Supabase, com os 19 já no banco, e reabrir o `6-ligar-robos-no-ideali.bat`: 3 por vez, uma volta por todos em umas 2 horas e meia.

### Até 1.000: robôs leves
A atualização 115 cria robôs sem senha que trabalham dentro do banco (pg_cron, tarefa `robos-leves`), com o PC desligado. Prova: `node leves.teste.js`. Parar: `select cron.unschedule('robos-leves');`

## Robôs que usam tudo (migration 125)
Rodam no banco, sem PC: vaga com questionário, teste com prazo, provas e entrevista **simulada** (funções de verdade, sem vídeo). Cada passo usa o login do robô e só envolve outros robôs.
- Ligar 20: `select public.odo_robos_liga(20);` (o número é o total; rodar com um maior aumenta)
- Desligar: `select public.odo_robos_para();` Todos os do banco: `select public.odo_robos_para(true);`
- O que fizeram e os erros: Gestão do CAD > Robôs de teste (só a master).
- Prova num banco local: `node tests/robos/tudo.teste.js 20 24` (robôs, horas simuladas).
- Telas de verdade com banco de teste (vaga, questionário, teste com foto, vídeo, chat, prova, 2ª entrevista, portfólio, mural, queda de internet): `node tests/robos/telas.teste.js [pasta dos prints]`. Não abre a internet.
