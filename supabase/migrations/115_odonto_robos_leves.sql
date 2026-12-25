-- 115 · Robôs leves: trabalham dentro do banco, sem PC ligado. Visíveis só para a master, como os da 114.
--   · seguem as mesmas regras de todo mundo: usam odo_rede_pede e odo_rede_responde (limite de 20 por dia, selo, sem repetir);
--   · nunca mexem com cliente de verdade (odo_par, da 114) e não têm senha: ninguém entra na conta deles;
--   · a Rede passa a listar até 1.000 profissionais e 1.000 vagas, com os de verdade sempre primeiro.
-- Parar:  select cron.unschedule('robos-leves');      Apagar os leves:  delete from auth.users where id in (select user_id from public.odo_robos where leve);
begin;
alter table public.odo_robos add column if not exists leve boolean not null default false;
alter table public.odo_robos add column if not exists andou_em timestamptz;
alter table public.odo_robos add column if not exists erro text;
create index if not exists odo_robos_vez on public.odo_robos (andou_em nulls first) where leve;

do $do$
declare r record; d text;
begin
  for r in select * from (values
    ('public.odo_rede_profs(text,text)','order by p.atualizado_em desc','order by public.odo_robo(p.user_id), p.atualizado_em desc'),
    ('public.odo_rede_profs(text,text)','limit 200','limit 1000'),
    ('public.odo_rede_vagas()','order by v->>''quando'' desc nulls last','order by public.odo_robo(e.user_id), v->>''quando'' desc nulls last'),
    ('public.odo_rede_vagas()','limit 500','limit 1000')) x(f, de, para) loop
    d := pg_get_functiondef(r.f::regprocedure);
    if position(r.para in d) > 0 then continue; end if;
    if (length(d) - length(replace(d, r.de, ''))) / length(r.de) <> 1 then raise exception 'A função % está diferente do esperado. Nada foi mudado.', r.f; end if;
    execute replace(d, r.de, r.para);
  end loop;
end $do$;

create or replace function public.odo_robo_um(a text[]) returns text language sql volatile set search_path to '' as $$ select a[1 + floor(random() * array_length(a,1))::int] $$;
-- os cargos do Ideali, por área da vaga
create or replace function public.odo_robo_cargos(p text) returns text[] language sql immutable set search_path to '' as $$ select case p
  when 'Dentista' then array['Clínico geral','Implantodontista','Ortodontista','Endodontista','Periodontista','Protesista','Odontopediatra','Cirurgião bucomaxilofacial','Harmonização orofacial']
  when 'Protético' then array['Cadista','Ceramista','Técnico em prótese total','Técnico em PPR','Protético de carga imediata','Operador de fresadora','Operador de impressora 3D','Auxiliar de bancada']
  when 'ASB / TSB' then array['ASB','TSB','ASB de cirurgia','Instrumentador(a)','Auxiliar de esterilização']
  when 'Corporativo' then array['Recepcionista','CRC (call center)','Atendente de leads','Gerente de atendimento','Auxiliar administrativo','Financeiro','Gerente administrativo','Gerente de clínica','Consultor(a) de orçamentos','Vendedor(a)','Gerente comercial','Comprador(a)','Estoquista','Social media','Tráfego / anúncios','Designer','Auxiliar de RH','Departamento pessoal']
  when 'Indústria e comércio' then array['Vendedor de balcão','Vendedor externo','Gerente de loja','Representante comercial','Televendas','Consultor(a) técnico','Especialista de produto','Técnico de equipamentos','Instalador']
  else array['Estágio em clínica','Estágio em laboratório','Monitoria','Primeiro emprego'] end $$;

-- cria q robôs leves, com nome, cidade, cargo, currículo e, em parte, empresa
create or replace function public.odo_robos_cria(q int) returns text language plpgsql security definer set search_path to '' as $$
declare i int; u uuid; eid uuid; sx text; n text; sb text; ci text[]; pf text; cg text; tp text; en text; anos int; em text; z float; wh text; base int; ho text := 'Seg a sex, 8h às 18h'; selo boolean; dono boolean;
  nf text[] := string_to_array('Adriana Alessandra Amanda Ana Bianca Bruna Carla Carolina Cecília Cíntia Clarice Cristiane Daniela Denise Eliane Elisa Érica Fabiana Flávia Gabriela Giovana Helena Heloísa Isabela Ivone Jéssica Joana Karina Larissa Letícia Lívia Lorena Luana Luciana Marcela Márcia Marina Michele Mônica Natália Paula Priscila Rafaela Raquel Regina Sabrina Sandra Silvana Simone Tatiana Teresa Vanessa Vera Viviane Yasmin',' ');
  nm text[] := string_to_array('Alan Alexandre Anderson André Antônio Arthur Bruno Caio Carlos César Cristiano Daniel Diego Douglas Edson Emerson Fábio Felipe Fernando Flávio Gabriel Geraldo Gilberto Guilherme Hélio Igor Ivan João Jorge José Júlio Leandro Leonardo Luiz Marcelo Márcio Marcos Mateus Maurício Murilo Nelson Otávio Paulo Pedro Rafael Renan Ricardo Roberto Samuel Sérgio Tiago Valter Vinícius Vitor Wesley',' ');
  ns text[] := string_to_array('Abreu Alencar Andrade Araújo Assis Bandeira Bastos Bezerra Borges Brandão Bueno Cabral Caldeira Campos Cardoso Carneiro Coelho Correia Cunha Dantas Dias Drummond Esteves Fagundes Farias Fontes Franco Furtado Garcia Gouveia Guerra Guimarães Lacerda Leite Macedo Machado Maia Marques Medeiros Menezes Miranda Moreira Nascimento Novaes Pacheco Paiva Peixoto Pereira Pimentel Queiroz Ramos Ribas Sampaio Santana Saraiva Serrano Siqueira Soares Tavares Toledo Vargas Vasconcelos Viana Xavier Zanetti',' ');
  ne text[] := string_to_array('Aliança,Alvorada,Âmbar,Araucária,Atrium,Bem-Te-Vi,Bosque,Cais,Canto,Cedro,Cerrado,Cristal,Dálias,Dois Irmãos,Esmeralda,Estação,Farol,Girassol,Horto,Ipê,Jacarandá,Jasmim,Lagoa,Laranjeiras,Manacá,Mirante,Nascente,Oliveiras,Orquídea,Pampulha,Pátio,Pinheiral,Pitanga,Ponte,Quaresmeira,Recanto,Sabiá,Safira,Serra Azul,Solar,Trilho,Vale Verde,Varanda,Vereda',',');
  cid text[] := string_to_array('SP|São Paulo|11,SP|São Paulo|11,SP|Campinas|19,SP|Santos|13,SP|Ribeirão Preto|16,SP|Sorocaba|15,SP|São José dos Campos|12,SP|Bauru|14,RJ|Rio de Janeiro|21,RJ|Rio de Janeiro|21,RJ|Niterói|21,RJ|Petrópolis|24,RJ|Duque de Caxias|21,MG|Belo Horizonte|31,MG|Uberlândia|34,MG|Juiz de Fora|32,PR|Curitiba|41,PR|Londrina|43,PR|Maringá|44,SC|Florianópolis|48,SC|Joinville|47,SC|Blumenau|47,RS|Porto Alegre|51,RS|Caxias do Sul|54,GO|Goiânia|62,GO|Anápolis|62,DF|Brasília|61,BA|Salvador|71,BA|Feira de Santana|75,PE|Recife|81,CE|Fortaleza|85,ES|Vitória|27,MT|Cuiabá|65,MS|Campo Grande|67,PA|Belém|91,AM|Manaus|92,RN|Natal|84,PB|João Pessoa|83',',');
begin
  if q < 1 or q > 1000 then raise exception 'Quantidade entre 1 e 1000.'; end if;
  if (select count(*) from public.odo_robos where leve) + q > 1000 then raise exception 'Já existem robôs leves demais. Nada foi mudado.'; end if;
  select count(*) into base from public.odo_robos;
  for i in 1..q loop
    -- código da Rede (P0000) sem repetir o de ninguém
    loop u := gen_random_uuid(); exit when not exists (select 1 from public.odo_perfis p where abs(hashtext(p.user_id::text)) % 10000 = abs(hashtext(u::text)) % 10000); end loop;
    sx := case when random() < .55 then 'Feminino' else 'Masculino' end; sb := public.odo_robo_um(ns);
    n := public.odo_robo_um(case when sx = 'Feminino' then nf else nm end)||' '||public.odo_robo_um(array_remove(ns, sb))||' '||sb;
    ci := string_to_array(public.odo_robo_um(cid),'|'); z := random(); tp := null; dono := false;
    if z < .45 then
      tp := case when z < .225 then 'clinica' when z < .40 then 'lab' when z < .4375 then 'dental' else 'escola' end;
      pf := case tp when 'clinica' then case when random() < .75 then 'Dentista' else 'Corporativo' end when 'lab' then 'Protético' when 'dental' then 'Indústria e comércio' else 'Corporativo' end;
      dono := tp in ('clinica','lab') and pf <> 'Corporativo' and random() < .4;
    else z := (z - .45) / .55; pf := case when z < .32 then 'Protético' when z < .64 then 'Dentista' when z < .82 then 'ASB / TSB' when z < .91 then 'Corporativo' when z < .955 then 'Indústria e comércio' else 'Estudante' end; end if;
    cg := case when dono then case tp when 'clinica' then 'Dono de clínica' else 'Dono de laboratório' end when tp is not null and pf = 'Corporativo' then 'Gerente administrativo' else public.odo_robo_um(public.odo_robo_cargos(pf)) end;
    anos := case when pf = 'Estudante' then 0 else greatest(case when tp is null then 0 else 4 end, floor(random() * random() * 24)::int) end;
    wh := ci[3]||'90001'||lpad((base + i)::text,4,'0');
    em := translate(lower(split_part(n,' ',1)||'.'||split_part(n,' ',3)),'áàâãéêíóôõúçÁÂÃÉÊÍÓÔÕÚÇ','aaaaeeiooouc'||'aaaeeiooouc')||'.l'||(base + i)||'@example.com';
    insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
      values('00000000-0000-0000-0000-000000000000',u,'authenticated','authenticated',em,'',now(),'{"provider":"email","providers":["email"]}',jsonb_build_object('nome',n,'senha_ok',1,'robo',1),now(),now(),'','','','');
    insert into public.odo_robos(user_id,leve) values(u,true);
    insert into public.odo_perfis(user_id,nome,whats,prof,cargo,idade,sexo,uf,cidade,formacao,situacao,resumo,softs,exp,aberto)
      values(u,n,wh,pf,cg,least(68,(case pf when 'Estudante' then 18 when 'Dentista' then 24 else 20 end) + anos + floor(random()*9)::int),sx,ci[1],ci[2],
        case pf when 'Dentista' then 'Graduação em Odontologia' when 'Estudante' then 'Graduação em Odontologia' when 'Protético' then 'Técnico em Prótese Dentária' when 'ASB / TSB' then 'Auxiliar em Saúde Bucal' else 'Ensino médio' end, case when pf = 'Estudante' then 'Cursando' else 'Concluído' end,
        case when dono then 'Tenho a minha própria empresa e acompanho tudo de perto.' when pf = 'Estudante' then 'Procuro '||lower(cg)||'.' else cg||case when anos > 0 then ' com '||anos||case when anos > 1 then ' anos' else ' ano' end||' de experiência.' else ' em começo de carreira.' end end||' '||
          public.odo_robo_um(case pf when 'Dentista' then array['Gosto de explicar o tratamento com calma.','Tenho interesse em planejamento digital.','Disponível para atender por dia ou por período.'] when 'Protético' then array['Cumpro prazo e aviso antes se algo mudar.','Trabalho com foto, cor e ensaio.','Gosto de bancada limpa e organizada.'] when 'ASB / TSB' then array['Cuido bem da esterilização e do material.','Tenho paciência com criança e idoso.'] when 'Estudante' then array['Quero aprender na prática.','Tenho as tardes livres.'] else array['Boa escrita e atendimento pelo WhatsApp.','Organização é o meu forte.','Aprendo sistema novo rápido.'] end),
        case when pf = 'Protético' and random() < .6 then case when random() < .5 then '[["Exocad","a"]]' else '[["3Shape","m"],["Meshmixer","m"]]' end else '[]' end::jsonb,
        case when anos > 0 then jsonb_build_array(jsonb_build_object('cargo',cg,'empresa',public.odo_robo_um(array['Clínica ','Laboratório ','Grupo '])||public.odo_robo_um(ne),'tipo','CLT','anos',anos)) else '[]'::jsonb end,
        tp is null or (not dono and pf in ('Dentista','Protético') and random() < .4));
    if tp is not null then
      loop en := replace(public.odo_robo_um(case tp when 'clinica' then array['Clínica # Odontologia','# Odonto','Sorriso #','Instituto # de Odontologia','Consultório #'] when 'lab' then array['Laboratório #','# Prótese Dentária','Ateliê # de Cerâmica','# Lab Digital','Oficina # de Prótese'] when 'dental' then array['Dental #','# Suprimentos Odontológicos'] else array['Escola Técnica #','Centro de Ensino #'] end),'#',public.odo_robo_um(ne)||case when random() < .5 then ' '||public.odo_robo_um(ns) else '' end);
        exit when not exists (select 1 from public.odo_empresas e where e.nome = en); end loop;
      loop eid := gen_random_uuid(); exit when not exists (select 1 from public.odo_empresas e where abs(hashtext(e.id::text)) % 100000 = abs(hashtext(eid::text)) % 100000); end loop;
      insert into public.odo_empresas(id,user_id,tipo,nome,uf,cidade,papel,dados,perfil) values(eid,u,tp,en,ci[1],ci[2],'faz','{"eq":[],"vagas":[],"criador":null}',
        jsonb_build_object('sobre',en||', em '||ci[2]||'. Atendemos com hora marcada e equipe própria.','esp','[]'::jsonb,'softs','[]'::jsonb,'maqs','[]'::jsonb,'prazos','[]'::jsonb,'entrega','[]'::jsonb,'fotos','[]'::jsonb,'horario',ho,'whats',wh,'whats_ab',false,'insta','','insta_ab',false));
      if random() < .75 then insert into public.odo_empresas_verif(empresa_id,forma,responsavel,cro,cro_uf,status,nome_ok,pedido_em,decidido_em,visto_em,motivo) values(eid,'cro',n,(20000 + base + i)::text,ci[1],'aprovada',en,now(),now(),now(),'Robô de teste'); end if;
    end if;
  end loop;
  delete from public.tipos_trabalho t using public.odo_robos r where r.user_id = t.user_id and r.leve; -- robô leve não usa o CAD
  return (select count(*) from public.odo_robos)||' robôs prontos';
end $$;

-- a vez de p_n robôs leves: cada um age como a própria conta, pelas mesmas funções que a tela usa
create or replace function public.odo_robos_anda(p_n int default 10) returns int language plpgsql security definer set search_path to '' as $$
declare r record; x record; e record; vs jsonb; ar text; cg text; dt text; feito int := 0; alvo text; h int := extract(hour from now() at time zone 'America/Sao_Paulo'); sal int; lim int;
begin
  if not pg_try_advisory_xact_lock(hashtext('odo_robos_anda')) then return 0; end if;
  if h between 1 and 5 then p_n := greatest(1, p_n / 5); end if; -- madrugada quase parada
  for r in select k.user_id, p.prof, p.cargo, p.aberto from public.odo_robos k join public.odo_perfis p using (user_id) where k.leve order by k.andou_em nulls first, random() limit p_n loop
    begin
      perform set_config('request.jwt.claims', json_build_object('sub', r.user_id, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', r.user_id::text, true);
      for x in select c.id from public.odo_rede_contatos c where c.para_user = r.user_id and c.status = 'enviado' and c.criado_em < now() - interval '5 minutes' order by c.criado_em limit 4 loop perform public.odo_rede_responde(x.id, random() < .7); end loop;
      select e1.* into e from public.odo_empresas e1 where e1.user_id = r.user_id limit 1;
      if e.id is not null then
        vs := coalesce(e.dados->'vagas','[]'::jsonb);
        if jsonb_array_length(vs) > 2 or (jsonb_array_length(vs) > 0 and random() < .25) then vs := vs - (jsonb_array_length(vs) - 1); end if;
        if jsonb_array_length(vs) = 0 or (jsonb_array_length(vs) < 3 and random() < .35) then
          ar := case e.tipo when 'clinica' then public.odo_robo_um(array['Dentista','Dentista','ASB / TSB','ASB / TSB','Corporativo','Estágio']) when 'lab' then public.odo_robo_um(array['Protético','Protético','Protético','Protético','Protético','Protético','Corporativo','Estágio']) when 'dental' then public.odo_robo_um(array['Indústria e comércio','Indústria e comércio','Corporativo']) else public.odo_robo_um(array['Corporativo','Estágio']) end;
          cg := case when ar = 'Estágio' then case when e.tipo = 'lab' then 'Estágio em laboratório' else 'Estágio em clínica' end else public.odo_robo_um(public.odo_robo_cargos(ar)) end;
          sal := 1700 + floor(random()*14)::int*100 + case when cg like 'Gerente%' then 1800 else 0 end;
          dt := case when ar = 'Estágio' then 'Estágio · Presencial · Seg a sex · '||public.odo_robo_um(array['Manhã','Tarde'])||' · Salário a combinar'
            when ar = 'Dentista' then 'PJ · Presencial · '||public.odo_robo_um(array['Seg a sex','Só sábados','1 ou 2 dias por semana'])||' · '||public.odo_robo_um(array['Comissão de 35%','Comissão de 40%','Comissão de 45%'])||' · CRO de dentista ativo'
            else 'CLT · Presencial · '||public.odo_robo_um(array['Seg a sex','Seg a sáb'])||' · '||public.odo_robo_um(array['Integral','Integral','Manhã','Tarde'])||' · Salário: R$ '||replace(to_char(sal,'FM9,999'),',','.')||' a R$ '||replace(to_char(sal + 300 + floor(random()*8)::int*100,'FM9,999'),',','.')||public.odo_robo_um(array['',' · Benefícios: Vale-transporte',' · Benefícios: Vale-transporte, Vale-refeição']) end;
          vs := jsonb_build_array(jsonb_build_object('id','nv_'||floor(extract(epoch from clock_timestamp())*1000)::bigint,'cargo',cg,'area',ar,'det',dt,'conf',random() < .06,'quando',to_char(now() at time zone 'America/Sao_Paulo','YYYY-MM-DD'))) || vs;
        end if;
        if vs is distinct from e.dados->'vagas' then update public.odo_empresas set dados = jsonb_set(coalesce(dados,'{}'::jsonb),'{vagas}',vs) where id = e.id; end if;
        if random() < .3 and public.odo_emp_selo(e.id) then -- chama um profissional robô que ainda não chamou
          select 'P'||lpad((abs(hashtext(p.user_id::text)) % 10000)::text,4,'0') into alvo from public.odo_perfis p join public.odo_robos k using (user_id)
           where p.aberto and p.user_id <> r.user_id and p.prof = any(case e.tipo when 'clinica' then array['Dentista','ASB / TSB','Corporativo'] when 'lab' then array['Protético'] when 'dental' then array['Indústria e comércio','Corporativo'] else array['Corporativo','Estudante'] end)
             and not exists (select 1 from public.odo_rede_contatos c where c.tipo = 'prof' and c.de_user = r.user_id and c.para_user = p.user_id) order by random() limit 1;
          if alvo is not null then perform public.odo_rede_pede('prof', alvo); end if;
        end if;
      end if;
      if r.aberto and (e.id is null or random() < .3) then -- procura vaga da área dele: a da master primeiro (até 25 robôs por vaga), depois a do mesmo cargo
        lim := case when random() < .3 then 2 else 1 end;
        for x in select 'VG'||md5(e2.id::text||':'||(v->>'id')) vg from public.odo_empresas e2 cross join lateral jsonb_array_elements(case when jsonb_typeof(e2.dados->'vagas')='array' then e2.dados->'vagas' else '[]'::jsonb end) v
           where e2.user_id <> r.user_id and public.odo_par(e2.user_id) and v->>'area' = case when r.prof = 'Estudante' then 'Estágio' else r.prof end and coalesce(v->>'id','') <> ''
             and not exists (select 1 from public.odo_rede_contatos c where c.tipo = 'vaga' and c.de_user = r.user_id and c.vaga_id = 'VG'||md5(e2.id::text||':'||(v->>'id')))
             and (public.odo_robo(e2.user_id) or (select count(*) from public.odo_rede_contatos c where c.vaga_id = 'VG'||md5(e2.id::text||':'||(v->>'id'))) < 25)
           order by public.odo_robo(e2.user_id), (v->>'cargo' = r.cargo) desc, random() limit lim loop
          begin perform public.odo_rede_pede('vaga', x.vg); exception when others then if sqlerrm not like 'REDE_LIMITE%' then raise; end if; end;
        end loop;
      end if;
      update public.odo_robos set andou_em = now(), erro = null where user_id = r.user_id; feito := feito + 1;
    exception when others then update public.odo_robos set andou_em = now(), erro = left(sqlerrm,200) where user_id = r.user_id; end;
  end loop;
  perform set_config('request.jwt.claims','',true), set_config('request.jwt.claim.sub','',true);
  if random() < .03 then -- faxina: conversa velha entre robôs, registro do relógio e robô com código igual ao de uma pessoa nova
    delete from public.odo_rede_contatos c where c.criado_em < now() - interval '15 days' and public.odo_robo(c.de_user) and public.odo_robo(c.para_user);
    update public.odo_perfis p set aberto = false from public.odo_robos k where k.user_id = p.user_id and p.aberto and exists (select 1 from public.odo_perfis g where g.aberto and not public.odo_robo(g.user_id) and abs(hashtext(g.user_id::text)) % 10000 = abs(hashtext(p.user_id::text)) % 10000);
    begin delete from cron.job_run_details d using cron.job j where j.jobid = d.jobid and j.jobname = 'robos-leves' and d.end_time < now() - interval '2 days'; exception when others then null; end;
  end if;
  return feito;
end $$;
revoke all on function public.odo_robo_um(text[]), public.odo_robo_cargos(text), public.odo_robos_cria(int), public.odo_robos_anda(int) from public, anon, authenticated;
commit;
select 'ok: 115 pronta' as resultado;
