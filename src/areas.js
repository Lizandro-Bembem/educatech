// Áreas orientadoras do EducaTech. Os textos abaixo são o padrão inicial; o administrador pode
// alterá-los em "Textos do site". Cada linha iniciada por "## " abre um novo tópico na página.

export const PUBLICOS = ['Professores da EJA', 'Gestão escolar', 'Coordenação pedagógica', 'Todos os profissionais'];

export const PRINCIPIOS = [
  ['🤝', 'Participação colaborativa', 'Considera as contribuições de professores e da gestão escolar.'],
  ['📚', 'Formação continuada', 'Une conhecimento técnico e pedagógico, planejamento e reflexão sobre a prática.'],
  ['🎯', 'Integração pedagógica', 'A tecnologia parte dos objetivos de aprendizagem, e não o contrário.'],
  ['🧑‍🎓', 'Especificidades da EJA', 'Reconhece trajetórias escolares, experiências de trabalho e contextos dos estudantes.'],
  ['♿', 'Inclusão e acessibilidade', 'Considera diferentes condições de acesso e participação.'],
  ['🔒', 'Uso crítico, ético e seguro', 'Privacidade, proteção de dados, autoria, direitos autorais e segurança.'],
  ['🔁', 'Teoria e prática', 'Aproxima o conhecimento teórico das situações concretas do trabalho docente.'],
];

export const AREAS = [
  {
    slug: 'gestao',
    caminho: '/gestao',
    nome: 'Gestão escolar e planejamento institucional',
    curto: 'Gestão escolar',
    icone: '🏫',
    imagem: '/static/gestao.svg',
    alt: 'Ilustração de um quadro de planejamento com itens marcados e um gráfico.',
    desc: 'Diagnóstico, planejamento, organização de recursos, acompanhamento e formação continuada.',
    publico: 'Direção, vice-direção, coordenação pedagógica e equipe de gestão.',
  },
  {
    slug: 'formacao',
    caminho: '/formacao',
    nome: 'Formação docente e práticas pedagógicas',
    curto: 'Formação docente',
    icone: '👩‍🏫',
    imagem: '/static/formacao.svg',
    alt: 'Ilustração de uma lousa digital diante de três estudantes adultos.',
    desc: 'Planejamento de aulas, metodologias, atividades, materiais digitais e reflexão sobre a prática.',
    publico: 'Professores e professoras da EJA.',
  },
  {
    slug: 'inclusao',
    caminho: '/inclusao',
    nome: 'Inclusão, acessibilidade, ética e segurança digital',
    curto: 'Inclusão e segurança',
    icone: '🛡️',
    imagem: '/static/inclusao.svg',
    alt: 'Ilustração de um escudo de proteção cercado por símbolos de acessibilidade e privacidade.',
    desc: 'Inclusão digital, acessibilidade, proteção de dados, direitos autorais, segurança e IA.',
    publico: 'Todos os profissionais da escola.',
  },
];

export const areaPorSlug = (slug) => AREAS.find((a) => a.slug === slug);

export const TEXTOS_AREAS = {
  area_gestao: `## Como usar esta área
As orientações abaixo são referências para análise e planejamento. Não há solução única: cada escola tem condições, pessoas e prioridades próprias. Adapte, discuta em equipe e registre as decisões.

## Diagnóstico das condições tecnológicas
Antes de planejar, levante o que existe e o que funciona de fato.
- Equipamentos: quantidade, estado de conservação e quem pode usar.
- Internet: alcance nas salas, estabilidade no turno noturno e limites de uso.
- Espaços: salas com energia, tomadas, projeção e som.
- Acesso dos estudantes: celular próprio, pacote de dados, familiaridade com os recursos.
- Suporte: quem resolve problemas e como são registrados.

## Necessidades formativas dos professores
- Ouça os docentes antes de definir temas de formação.
- Diferencie dificuldades técnicas (usar a ferramenta) de dificuldades pedagógicas (ensinar com ela).
- Garanta que as respostas não sejam usadas para avaliar ou expor profissionais.
- Retorne à equipe uma síntese do que foi levantado e do que será feito.

## Planejamento institucional
- Relacione o uso das tecnologias ao Projeto Político-Pedagógico (PPP) e aos objetivos da EJA.
- Defina poucas prioridades, com responsáveis, prazos e formas de acompanhamento.
- Preveja alternativas para quando não houver internet ou equipamento suficiente.
- Revise o plano periodicamente com a participação dos professores.

## Organização e uso dos recursos tecnológicos
- Mantenha um inventário atualizado dos equipamentos.
- Combine um sistema simples de agendamento e de registro de problemas.
- Estabeleça regras claras de uso, guarda, carregamento e contas de acesso.
- Considere a Lei nº 15.100/2025, que trata do uso de aparelhos eletrônicos pessoais nas escolas e admite o uso para fins pedagógicos sob orientação docente.

## Acompanhamento pedagógico
- Acompanhe para apoiar, não para fiscalizar.
- Observe se o recurso contribuiu para o objetivo de aprendizagem.
- Registre barreiras de participação dos estudantes e encaminhamentos.
- Use os registros para rever o planejamento e a formação.

## Formação continuada
- Prefira encontros curtos e frequentes, ligados a situações reais de sala de aula.
- Alterne estudo, experimentação, aplicação e partilha dos resultados.
- Valorize o conhecimento que já existe na própria equipe.
- Reserve tempo institucional para a formação.

## Documentos e informações importantes
Mantenha acessíveis o PPP, o regimento, o calendário, o plano de ação e as normas de uso dos recursos. Publique apenas documentos autorizados e sem dados pessoais de estudantes ou servidores.`,

  area_formacao: `## Quem são os estudantes da EJA
Jovens, adultos e idosos chegam com trajetórias escolares interrompidas ou diversas, experiências de trabalho, saberes do cotidiano e condições de acesso muito diferentes.
- Comece pelo que a turma já sabe e já usa.
- Proponha temas ligados ao trabalho, à comunidade e aos direitos.
- Evite linguagem e materiais infantilizados.
- Respeite o tempo de cada pessoa e acolha o erro como parte do aprendizado.

## Planejamento de aulas
Siga esta ordem: primeiro o objetivo, depois o recurso.
1. Qual aprendizagem se espera?
2. O que os estudantes já conhecem sobre o assunto?
3. Que atividade leva ao objetivo?
4. A tecnologia ajuda em quê? Se não ajudar, não use.
5. Há equipamento, internet e familiaridade suficientes?
6. Qual é o plano alternativo sem internet?
7. Como você vai saber se houve aprendizagem?

## Metodologias com recursos digitais
- Aprendizagem baseada em problemas: a turma investiga uma questão do bairro ou do trabalho.
- Rotação por estações: grupos se revezam entre atividades com e sem aparelhos.
- Sala de aula invertida (com cautela): material curto enviado antes, sem exigir internet em casa.
- Projetos: produção de um mural, podcast, vídeo ou cartilha sobre tema escolhido pela turma.
- Trabalho em duplas: quem tem mais familiaridade apoia, sem fazer pelo colega.

## Recursos e objetivos de aprendizagem
- Ler e interpretar: textos digitais, leitor de tela, comparação de notícias.
- Escrever: editor de texto, mensagens, formulários, ditado por voz para rascunho.
- Expressar-se oralmente: gravação de áudio e escuta coletiva.
- Resolver problemas matemáticos: calculadora, planilha de orçamento doméstico, simuladores.
- Investigar: busca orientada, mapas, fotografias do território.
- Colaborar: mural ou documento compartilhado, sem expor dados pessoais.

## Exemplos em sala de aula
- Orçamento da família em planilha ou no papel, com calculadora do celular.
- Leitura de contas de água e luz fotografadas, com dados pessoais cobertos.
- Simulação de preenchimento de formulários e currículos com dados fictícios.
- Comparação entre uma mensagem enganosa e uma fonte confiável.
- Mapa da comunidade com serviços públicos conhecidos pela turma.

## Produção de materiais didáticos digitais
- Use frases curtas, letras grandes, bom contraste e uma ideia por tela.
- Gere arquivos leves (PDF compactado, áudio curto) para quem tem poucos dados.
- Descreva imagens e legende vídeos.
- Cite as fontes e use imagens próprias, em domínio público ou com licença aberta.
- Teste no celular antes de enviar à turma.

## Sugestões de atividades
Veja os roteiros prontos para adaptar nos materiais desta área, logo abaixo, e na seção Atividades pedagógicas.

## Perguntas para refletir sobre a prática
- Que objetivo justificou o uso da tecnologia nesta aula?
- Quem participou pouco? Por quê?
- As experiências dos estudantes apareceram na atividade?
- Alguém ficou de fora por falta de aparelho, dados ou familiaridade?
- O que manter, mudar ou retirar na próxima vez?
- O que você gostaria de estudar com os colegas?`,

  area_inclusao: `## Inclusão digital
Incluir é mais do que oferecer aparelhos: é garantir que cada pessoa participe, compreenda e produza.
- Ensine o básico sem pressa e sem constrangimento.
- Combine atividades com e sem aparelhos.
- Não condicione nota ou participação a ter celular ou internet.

## Diferentes condições de acesso
- Sem internet: baixe o material antes, imprima ou trabalhe em grupo com um aparelho.
- Internet limitada: prefira texto e áudio curto a vídeo; avise o tamanho dos arquivos.
- Poucos aparelhos: rotação de grupos e projeção coletiva.
- Pouca familiaridade: demonstração passo a passo, glossário e apoio entre pares.

## Acessibilidade
- Aumente a letra, use alto contraste e leitor de tela do próprio aparelho.
- Inclua legendas, transcrição e descrição de imagens.
- Não transmita informação apenas pela cor.
- O VLibras traduz conteúdos digitais em português para Libras.
- Pergunte ao estudante do que ele precisa; não presuma.

## Privacidade e proteção de dados
A Lei Geral de Proteção de Dados (Lei nº 13.709/2018) protege informações pessoais.
- Colete somente o necessário e explique para que será usado.
- Não publique nomes, notas, listas, documentos ou dados de saúde de estudantes.
- Peça autorização para usar imagem e voz; de menores de idade, aos responsáveis.
- Não deixe contas abertas em aparelhos compartilhados.

## Direitos autorais e autoria
A Lei nº 9.610/1998 protege obras. Estar na internet não significa estar liberado.
- Cite autor, título e fonte.
- Prefira materiais em domínio público ou com licença aberta, como as Creative Commons.
- Identifique quem produziu os materiais da escola, inclusive os estudantes, com consentimento.

## Segurança na internet
- Use senhas longas e diferentes; ative a verificação em duas etapas.
- Desconfie de urgência, prêmios e pedidos de código por mensagem.
- Nunca compartilhe senha ou código de confirmação.
- Saiba onde buscar ajuda: a SaferNet Brasil recebe denúncias e orienta.

## Avaliação crítica de informações
- Quem publicou? Quando? Com que interesse?
- Outras fontes confiáveis confirmam?
- A imagem ou o áudio podem ter sido montados ou gerados por IA?
- Na dúvida, não compartilhe.

## Uso responsável da inteligência artificial
- A IA pode errar, inventar fontes e reproduzir preconceitos: revise sempre.
- Não insira dados pessoais de estudantes, servidores ou documentos internos.
- Informe quando um material foi produzido com apoio de IA.
- A decisão pedagógica e a avaliação continuam sendo humanas.
- Verifique a idade mínima e os termos de uso de cada ferramenta.`,
};

// Divide o texto de uma área em tópicos (um para cada "## ").
export function topicos(texto) {
  return String(texto).split(/^## +/m).filter((t) => t.trim()).map((parte) => {
    const [titulo, ...corpo] = parte.split(/\r?\n/);
    return { titulo: titulo.trim(), corpo: corpo.join('\n').trim() };
  });
}
