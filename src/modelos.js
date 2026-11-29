// Materiais-modelo iniciais. São inseridos uma única vez; depois o administrador pode editar,
// esconder ou excluir pelo painel. São sugestões do EducaTech, não documentos oficiais.
import { db, salvarAjuste, transacao } from './db.js';
import { textoDeBusca } from './conteudos.js';

const AUTORIA = 'EducaTech (modelo sugerido, versão inicial)';
const ACESSO_LIVRE = 'Acesso livre. Pode ser lido no celular, impresso ou baixado em Word.';
const L = '______________________________';

const MODELOS = [
  {
    secao: 'documentos', area: 'gestao', categoria: 'Gestão escolar', publico: 'Gestão escolar', destaque: 1,
    titulo: 'Roteiro de diagnóstico das condições tecnológicas da escola',
    resumo: 'Instrumento para levantar equipamentos, internet, espaços, acesso dos estudantes e suporte.',
    finalidade: 'Conhecer as condições reais antes de planejar o uso das tecnologias.',
    orientacoes_uso: 'Preencher em equipe, visitando os espaços. Repetir a cada semestre e comparar.',
    texto: `## Identificação
- Data do levantamento: ${L}
- Responsáveis: ${L}
## Equipamentos
- Computadores ou notebooks em funcionamento: ${L}
- Projetores, TVs e caixas de som: ${L}
- Tablets ou celulares da escola: ${L}
- Equipamentos parados e motivo: ${L}
## Internet
- ☐ Chega às salas  ☐ Apenas a alguns espaços  ☐ Não há
- ☐ Estável no turno noturno  ☐ Instável
- Quem pode usar a rede: ${L}
## Acesso dos estudantes da EJA
- ☐ A maioria tem celular  ☐ Parte tem  ☐ Poucos têm
- Limitações de dados móveis observadas: ${L}
- Familiaridade com os recursos: ${L}
## Acessibilidade e suporte
- Recursos de acessibilidade disponíveis: ${L}
- Quem dá suporte técnico: ${L}
## Síntese
- O que já pode ser usado: ${L}
- O que precisa de providência: ${L}`,
  },
  {
    secao: 'documentos', area: 'gestao', categoria: 'Gestão escolar', publico: 'Coordenação pedagógica',
    titulo: 'Questionário de necessidades formativas dos professores',
    resumo: 'Perguntas para identificar temas, dificuldades e formatos de formação desejados.',
    finalidade: 'Planejar a formação continuada a partir do que os docentes indicam.',
    orientacoes_uso: 'Aplicar sem exigir identificação. Apresentar à equipe apenas a síntese das respostas.',
    texto: `## Prática atual
1. Quais recursos digitais você usa nas aulas da EJA? ${L}
2. Para quais objetivos de aprendizagem? ${L}
## Dificuldades
- ☐ Usar os equipamentos  ☐ Planejar atividades  ☐ Falta de internet  ☐ Falta de tempo
- ☐ Participação dos estudantes  ☐ Segurança e privacidade  ☐ Inteligência artificial
3. Descreva uma situação concreta em que precisou de apoio: ${L}
## Formação desejada
4. Temas prioritários: ${L}
- ☐ Oficina prática  ☐ Estudo em grupo  ☐ Acompanhamento em sala  ☐ Material para estudo individual
5. Melhor dia e horário: ${L}
6. O que você poderia compartilhar com os colegas? ${L}`,
  },
  {
    secao: 'documentos', area: 'gestao', categoria: 'Planejamento', publico: 'Gestão escolar',
    titulo: 'Modelo de plano de ação institucional para integração das tecnologias',
    resumo: 'Estrutura para definir prioridades, responsáveis, prazos e formas de acompanhamento.',
    finalidade: 'Transformar o diagnóstico em ações viáveis e acompanháveis.',
    orientacoes_uso: 'Escolher no máximo três prioridades por período e ligar cada uma ao PPP.',
    texto: `## Ponto de partida
- Principais resultados do diagnóstico: ${L}
- Necessidades formativas identificadas: ${L}
- Relação com o PPP: ${L}
## Prioridade 1
- Objetivo: ${L}
- Ações: ${L}
- Recursos necessários: ${L}
- Responsáveis: ${L}
- Prazo: ${L}
- Como acompanhar: ${L}
- Alternativa se faltar internet ou equipamento: ${L}
## Prioridade 2
- Objetivo, ações, responsáveis e prazo: ${L}
## Revisão
- Data da próxima reunião de revisão: ${L}
- O que avançou, o que mudar: ${L}`,
  },
  {
    secao: 'documentos', area: 'gestao', categoria: 'Avaliação', publico: 'Coordenação pedagógica',
    titulo: 'Instrumento de acompanhamento pedagógico do uso das tecnologias',
    resumo: 'Registro formativo de atividades com tecnologia, participação e encaminhamentos.',
    finalidade: 'Apoiar o professor e alimentar o planejamento e a formação.',
    orientacoes_uso: 'Preencher junto com o professor. Não usar como instrumento de punição ou comparação.',
    texto: `## Atividade
- Turma e componente curricular: ${L}
- Objetivo de aprendizagem: ${L}
- Recurso utilizado: ${L}
## Observações
- ☐ O recurso contribuiu para o objetivo  ☐ Em parte  ☐ Não contribuiu
- Participação dos estudantes: ${L}
- Barreiras de acesso ou acessibilidade: ${L}
- Cuidados com privacidade e autoria: ${L}
## Diálogo
- O que funcionou: ${L}
- O que o professor deseja mudar: ${L}
- Apoio necessário e responsável: ${L}`,
  },
  {
    secao: 'orientacoes', area: 'gestao', categoria: 'Planejamento', publico: 'Coordenação pedagógica',
    titulo: 'Roteiro de encontro de formação continuada (90 minutos)',
    resumo: 'Proposta de encontro que une estudo, experimentação e planejamento.',
    finalidade: 'Organizar a formação ligada à prática da EJA.',
    orientacoes_uso: 'Ajustar os tempos à realidade da equipe e registrar os encaminhamentos.',
    texto: `## Antes
- Escolher um tema indicado pelos professores e testar os equipamentos.
## Durante
1. Acolhida e situação concreta da sala de aula (15 min)
2. Estudo de um texto curto ou exemplo (20 min)
3. Experimentação da ferramenta em duplas (25 min)
4. Planejamento de uma aula com objetivo definido (20 min)
5. Partilha, dúvidas e combinados (10 min)
## Depois
- Cada participante aplica o que for viável e relata no encontro seguinte.`,
  },
  {
    secao: 'documentos', area: 'gestao', categoria: 'Gestão escolar', publico: 'Todos os profissionais',
    titulo: 'Legislação de referência: EJA, tecnologia, dados e acessibilidade',
    resumo: 'Links para as leis citadas no EducaTech, no portal do Planalto.',
    finalidade: 'Consultar as fontes legais ao planejar e decidir.',
    orientacoes_uso: 'Conferir sempre o texto atualizado e as normas da rede estadual e do Conselho de Educação.',
    acesso: 'Acesso livre. Os links exigem internet.',
    texto: `## Educação
- Lei de Diretrizes e Bases (Lei nº 9.394/1996), ver o art. 37 sobre a EJA: https://www.planalto.gov.br/ccivil_03/leis/l9394.htm
- Política Nacional de Educação Digital (Lei nº 14.533/2023): https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14533.htm
- Uso de aparelhos eletrônicos nas escolas (Lei nº 15.100/2025): https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15100.htm
## Direitos e proteção
- Proteção de dados pessoais (Lei nº 13.709/2018): https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm
- Direitos autorais (Lei nº 9.610/1998): https://www.planalto.gov.br/ccivil_03/leis/l9610.htm
- Lei Brasileira de Inclusão (Lei nº 13.146/2015): https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13146.htm`,
  },
  {
    secao: 'atividades', area: 'formacao', categoria: 'EJA', publico: 'Professores da EJA', destaque: 1,
    titulo: 'Modelo de plano de aula com tecnologias para a EJA',
    resumo: 'Parte do objetivo de aprendizagem e dos saberes da turma até a avaliação.',
    finalidade: 'Planejar o uso de recursos digitais com intenção pedagógica.',
    orientacoes_uso: 'Preencher o objetivo antes de escolher o recurso. Sempre prever alternativa sem internet.',
    texto: `## Identificação
- Turma, componente e duração: ${L}
## Ponto de partida
- Objetivo de aprendizagem: ${L}
- Saberes e experiências dos estudantes sobre o tema: ${L}
- Condições de acesso da turma: ${L}
## Desenvolvimento
- Atividade: ${L}
- Recurso digital e o que ele acrescenta: ${L}
- Alternativa sem internet ou aparelho: ${L}
- Acessibilidade: ${L}
- Cuidados com dados, imagem e autoria: ${L}
## Avaliação e reflexão
- Como verificar a aprendizagem: ${L}
- O que mudar na próxima vez: ${L}`,
  },
  {
    secao: 'atividades', area: 'formacao', categoria: 'Linguagens', publico: 'Professores da EJA',
    titulo: 'Roteiro de atividade: verificar antes de compartilhar',
    resumo: 'Leitura crítica de mensagens que circulam nos celulares da turma.',
    finalidade: 'Desenvolver leitura crítica e avaliação de informações.',
    orientacoes_uso: 'Levar mensagens impressas, sem nomes ou telefones. Funciona também sem internet.',
    texto: `## Objetivo
Reconhecer sinais de desinformação e conferir uma informação antes de repassar.
## Passos
1. Conversa: quem já recebeu uma notícia que depois descobriu ser falsa?
2. Em grupos, analisar uma mensagem: quem escreveu, quando, com que intenção?
3. Procurar a mesma informação em fontes confiáveis (com internet) ou comparar com textos impressos.
4. Escrever ou gravar uma orientação curta para a família.
## Avaliação
O estudante explica ao menos dois critérios usados para verificar.`,
  },
  {
    secao: 'atividades', area: 'formacao', categoria: 'Linguagens', publico: 'Professores da EJA',
    titulo: 'Roteiro de atividade: memórias de trabalho em áudio',
    resumo: 'Os estudantes contam, em áudio curto ou por escrito, um saber aprendido no trabalho.',
    finalidade: 'Valorizar trajetórias e desenvolver oralidade e escrita.',
    orientacoes_uso: 'A participação gravada é opcional. Não publicar sem autorização por escrito.',
    texto: `## Objetivo
Organizar oralmente uma experiência e transformá-la em texto.
## Passos
1. Roda de conversa sobre trabalhos que a turma já fez.
2. Cada pessoa planeja em três tópicos: o que fazia, o que aprendeu, a quem ensinaria.
3. Gravar até 2 minutos no celular, ou contar a um colega.
4. Ouvir, transcrever um trecho e revisar juntos.
## Cuidados
Evitar nomes de empresas, endereços e situações que exponham alguém.`,
  },
  {
    secao: 'tutoriais', area: 'formacao', categoria: 'Tecnologias digitais', publico: 'Todos os profissionais',
    titulo: 'Tutorial: como criar um formulário online',
    resumo: 'Passo a passo no Google Formulários para levantamentos simples.',
    finalidade: 'Coletar informações para o planejamento de forma organizada.',
    orientacoes_uso: 'Pedir apenas os dados necessários e explicar a finalidade no início do formulário.',
    acesso: 'Gratuito; quem cria precisa de conta Google e internet. Os botões podem mudar com o tempo.',
    link_url: 'https://forms.google.com',
    texto: `## Passo a passo
1. Acesse o Google Formulários e entre com a sua conta.
2. Escolha um formulário em branco e escreva o título.
3. Na descrição, explique para que servem as respostas.
4. Adicione perguntas curtas e escolha o tipo de resposta.
5. Em configurações, evite coletar e-mail se não for necessário.
6. Visualize no celular e envie o link.
## Sem internet
Imprima as perguntas e registre a síntese depois.`,
  },
  {
    secao: 'tutoriais', area: 'formacao', categoria: 'Tecnologias digitais', publico: 'Professores da EJA',
    titulo: 'Plataformas e recursos educacionais para conhecer',
    resumo: 'Sugestões de portais com materiais, cursos e simuladores.',
    finalidade: 'Encontrar recursos para planejar aulas e estudar.',
    orientacoes_uso: 'Testar antes, verificar termos de uso e adequar a linguagem à EJA. A indicação não é patrocínio.',
    acesso: 'Exigem internet; alguns pedem cadastro.',
    texto: `## Formação de professores
- AVAMEC, cursos do Ministério da Educação: https://avamec.mec.gov.br
## Materiais e simuladores
- MEC RED, recursos educacionais digitais: https://mecred.mec.gov.br
- PhET, simulações de ciências e matemática: https://phet.colorado.edu/pt_BR/
- Khan Academy em português: https://pt.khanacademy.org
## Acervos e licenças abertas
- Portal Domínio Público: http://www.dominiopublico.gov.br
- Creative Commons Brasil: https://br.creativecommons.net
## Acessibilidade e segurança
- VLibras: https://www.gov.br/governodigital/pt-br/acessibilidade-e-usuario/vlibras
- SaferNet Brasil: https://new.safernet.org.br`,
  },
  {
    secao: 'inteligencia-artificial', area: 'inclusao', categoria: 'Tecnologias digitais', publico: 'Professores da EJA',
    destaque: 1,
    titulo: 'Guia inicial: inteligência artificial no planejamento docente',
    resumo: 'Usos possíveis, cuidados e um modelo de pedido para a ferramenta.',
    finalidade: 'Apoiar o uso crítico e ético da IA, sem substituir a decisão do professor.',
    orientacoes_uso: 'Revisar tudo o que a ferramenta produzir e nunca inserir dados pessoais.',
    texto: `## Usos possíveis
- Sugerir variações de uma atividade.
- Simplificar a linguagem de um texto, mantendo o sentido.
- Criar perguntas para discussão.
## Exemplo de pedido
"Sugira três atividades sobre porcentagem para adultos que trabalham, usando situações de compra, sem precisar de internet."
## Antes de usar o resultado
- ☐ Conferi fatos, cálculos e fontes
- ☐ Adequei à minha turma
- ☐ Não há preconceitos nem infantilização
- ☐ Não inseri dados de estudantes ou da escola
- ☐ Vou informar que houve apoio de IA`,
  },
  {
    secao: 'orientacoes', area: 'inclusao', categoria: 'Gestão escolar', publico: 'Todos os profissionais',
    titulo: 'Checklist antes de publicar: privacidade, autoria e autorização',
    resumo: 'Conferência rápida antes de divulgar textos, fotos, áudios ou trabalhos.',
    finalidade: 'Prevenir exposição de dados e uso indevido de obras e imagens.',
    orientacoes_uso: 'Usar sempre antes de publicar no EducaTech ou em outros canais da escola.',
    texto: `- ☐ Há autorização por escrito para imagem, voz, nome e trabalho
- ☐ Não aparecem documentos, endereços, telefones, notas ou dados de saúde
- ☐ Quem produziu está identificado como deseja
- ☐ Textos, imagens e músicas de terceiros têm fonte e permissão ou licença
- ☐ O arquivo não traz informações internas não autorizadas
- ☐ Há descrição de imagens e legenda, quando necessário
- ☐ Alguém além de quem produziu revisou`,
  },
  {
    secao: 'orientacoes', area: '', categoria: 'EJA', publico: 'Professores da EJA',
    titulo: 'Roteiro para relato de experiência pedagógica',
    resumo: 'Como registrar uma experiência para análise antes de qualquer publicação.',
    finalidade: 'Organizar a partilha de práticas com contexto, reflexão e autorização.',
    orientacoes_uso: 'Entregar à equipe responsável. O envio não garante publicação: há análise e moderação.',
    texto: `## Contexto
- Turma e componente (sem nomes de estudantes): ${L}
- Autoria do relato: ${L}
## Experiência
- Objetivo de aprendizagem: ${L}
- O que foi feito, em quantas aulas: ${L}
- Recursos usados e condições de acesso: ${L}
## Reflexão
- O que os estudantes trouxeram: ${L}
- Dificuldades e como foram tratadas: ${L}
- O que faria diferente: ${L}
## Autorização
- ☐ Autorizo a publicação do relato após revisão
- ☐ As imagens e vozes incluídas têm autorização por escrito
- Assinatura e data: ${L}`,
  },
];

export function inserirModelos() {
  if (db.prepare("SELECT 1 FROM ajustes WHERE chave = 'modelos_v1'").get()) return;
  const categoria = db.prepare('SELECT id, nome FROM categorias WHERE nome = ?');
  const inserir = db.prepare(`INSERT INTO conteudos (secao, area, titulo, resumo, texto, categoria_id, autoria, link_url,
    finalidade, publico, orientacoes_uso, acesso, destaque, busca) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  transacao(() => {
    for (const modelo of MODELOS) {
      const k = categoria.get(modelo.categoria);
      const c = { autoria: AUTORIA, acesso: ACESSO_LIVRE, link_url: '', destaque: 0, ...modelo };
      inserir.run(c.secao, c.area, c.titulo, c.resumo, c.texto, k?.id ?? null, c.autoria, c.link_url, c.finalidade,
        c.publico, c.orientacoes_uso, c.acesso, c.destaque, textoDeBusca(c, k?.nome));
    }
    salvarAjuste('modelos_v1', '1');
  });
}
