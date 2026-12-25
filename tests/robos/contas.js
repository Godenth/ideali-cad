// Os 20 robôs. Tudo inventado; e-mails em example.com (não existem de verdade).
// Rua, bairro e CEP combinam com a cidade no jeito, mas a rua não existe; telefones começam com 90000/3000 para não cair em ninguém.
const end=[['SP','Campinas','19','Rua das Magnólias Azuis, 482, sala 31','Jardim Alvorada','13099-901'],['SP','São Paulo','11','Rua Professor Anselmo Quintela, 1170, conj. 84','Vila Serena','04099-902'],
 ['RJ','Rio de Janeiro','21','Rua Capitão Leôncio Bastos, 65, loja B','Jardim do Sol','20999-903'],['MG','Belo Horizonte','31','Avenida Doutor Olavo Peçanha, 933, 5º andar','Novo Horizonte','30999-904'],
 ['PR','Curitiba','41','Rua Engenheiro Tomás Valadão, 218','Alto das Araucárias','80999-905'],['GO','Goiânia','62','Avenida das Palmeiras Reais, 1540, sala 12','Setor Primavera','74999-906'],
 ['RJ','Niterói','21','Rua Almirante Jorge Saldanha Prado, 77, sala 402','Praia Nova','24999-907'],['SP','Santos','13','Rua Comendador Elias Monteverde, 309','Vila do Mar','11099-908']];
const FORM={'Dentista':['Graduação em Odontologia','Concluído'],'Protético':['Técnico em Prótese Dentária','Concluído'],'ASB / TSB':['Auxiliar em Saúde Bucal','Concluído'],'Corporativo':['Ensino médio','Concluído'],'Estudante':['Graduação em Odontologia','Cursando']};
const emp=(k,nome,sexo,emp,dom,tipo,selo)=>({k,papel:'empresa',nome,sexo,emp,dom,tipo,selo});
const pro=(k,nome,sexo,prof,cargo,anos,antes,softs,resumo)=>({k,papel:'prof',nome,sexo,prof,cargo,anos,antes,softs,resumo});
const L=[
 emp('E1','Mariana Azevedo Lins','Feminino','Clínica Aurora Odontologia','clinicaaurora','clinica','cnpj'),emp('E2','Rodrigo Teles Barreto','Masculino','Bela Vista Odonto','belavistaodonto','clinica','cnpj'),
 emp('E3','Patrícia Nogueira Salles','Feminino','Clínica Sorriso do Porto','sorrisodoporto','clinica',''),emp('E4','Eduardo Camargo Pires','Masculino','Laboratório Delta Prótese','deltaprotese','lab','cnpj'),
 emp('E5','Sônia Ribeiro Falcão','Feminino','Laboratório Arte em Cera','arteemcera','lab',''),emp('E6','Wagner Duarte Meireles','Masculino','Fênix Prótese Dentária','fenixprotese','lab','cro'),
 emp('E7','Cláudia Pacheco Moura','Feminino','Dental Gama Suprimentos','dentalgama','dental','cnpj'),emp('E8','Henrique Vasques Leal','Masculino','Escola Técnica Horizonte','escolahorizonte','escola','cnpj'),
 pro('P1','Lucas Ferreira Antunes','Masculino','Protético','Cadista',6,'Laboratório Nova Forma',['Exocad','Meshmixer'],'Cadista com foco em coroas e protocolos sobre implante. Organizado com prazos e acostumado a falar direto com o dentista.'),
 pro('P2','Beatriz Monteiro Rocha','Feminino','Protético','Ceramista',9,'Ateliê Cerâmico Vidra',['Exocad'],'Ceramista de estética anterior: facetas, estratificação e maquiagem. Gosto de trabalhar com foto e ensaio.'),
 pro('P3','Jonas Batista Cordeiro','Masculino','Protético','Auxiliar de bancada',1,'Laboratório Nova Forma',[],'Comecei na bancada, com gesso e acabamento. Quero crescer para a cerâmica.'),
 pro('P4','Fernanda Lopes Quintão','Feminino','Dentista','Clínico geral',4,'Clínica Vida Leve',[],'Clínica geral com bom trato com criança e idoso. Atendo dentística, urgência e profilaxia.'),
 pro('P5','Gustavo Amaral Siqueira','Masculino','Dentista','Ortodontista',8,'OrtoCentro Paulista',[],'Ortodontista com experiência em aparelho fixo e alinhadores. Disponível para atender por dia.'),
 pro('P6','Renata Couto Vilela','Feminino','Dentista','Implantodontista',12,'Instituto Raiz',[],'Implantes unitários e reabilitação total, com planejamento digital e cirurgia guiada.'),
 pro('P7','Aline Barros Teixeira','Feminino','ASB / TSB','ASB',3,'Clínica Vida Leve',[],'Auxiliar com prática em esterilização, instrumentação e organização de agenda.'),
 pro('P8','Débora Freitas Pinho','Feminino','ASB / TSB','TSB',7,'Odonto Central',[],'Técnica em saúde bucal. Faço profilaxia, moldagem e apoio em cirurgia.'),
 pro('P9','Camila Prado Rezende','Feminino','Corporativo','Recepcionista',5,'Odonto Central',[],'Recepção, confirmação de agenda pelo WhatsApp e orçamento. Gosto de atender gente.'),
 pro('P10','Thiago Moraes Galvão','Masculino','Estudante','Estágio em clínica',0,'',[],'Aluno do sétimo período procurando estágio para a tarde.'),
 Object.assign(pro('F1','Juliana Castro Neves','Feminino','Corporativo','Recepcionista',2,'',[],''),{papel:'func',de:'E1'}),
 Object.assign(pro('M1','Conta Master de Teste','Masculino','Dentista','Clínico geral',0,'',[],''),{papel:'master'})];
const sem=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
L.forEach((c,i)=>{const e=end[i%8],n=sem(c.nome).split(' ');Object.assign(c,{i,uf:e[0],cidade:e[1],end:e[3],bairro:e[4],cep:e[5],idade:23+(c.anos||12)+i%4,senha:'teste-'+c.k+'-robo',whats:e[2]+'90000'+String(1100+i*37),tel:'('+e[2]+') 3000-'+(2100+i*13)});
  c.email=n[0]+'.'+n[n.length-1]+(c.dom?'@'+c.dom+'.example.com':'@example.com'); // example.com é reservado: nunca chega a ninguém
  c.prof=c.prof||(c.tipo==='lab'?'Protético':c.tipo==='clinica'?'Dentista':'Corporativo');c.cargo=c.cargo||(c.tipo==='lab'?'Ceramista':c.tipo==='clinica'?'Clínico geral':'Gerente');c.escola=FORM[c.prof][0];c.sit=FORM[c.prof][1];});
// CNPJ inventado, só com a conta dos dígitos certa
function cnpj(n){let b='00'+String(990000+n).padStart(6,'0')+'0001';for(let k=0;k<2;k++){let s=0,w=2;for(let i=b.length-1;i>=0;i--){s+=+b[i]*w;w=w===9?2:w+1;}const r=s%11;b+=r<2?0:11-r;}return b;}
const FRASES={clinica:['Preciso de ASB, CLT, seg a sex, integral, salário de 1800 a 2300, vale-transporte','Procuro recepcionista CLT, segunda a sexta, manhã, 2000 reais, com experiência de 1 ano','Clínico geral PJ, sábados, comissão de 40%, com CRO','Ortodontista PJ, 1 vez por semana, comissão de 45%'],
 lab:['Ceramista CLT com 3 anos de experiência, seg a sex, integral, de 3000 a 4500','Cadista PJ, home office, por produção, exocad','Auxiliar de bancada CLT, seg a sex, integral, 1900 reais, sem experiência'],
 dental:['Recepcionista CLT, seg a sex, integral, 2100 reais','ASB freela, sábados, diária de 200'],escola:['Recepcionista CLT, seg a sex, manhã, 1900 reais','Estágio em clínica, seg a sex, tarde']};
module.exports={L,cnpj,FRASES};
