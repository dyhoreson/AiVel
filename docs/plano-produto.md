# Plano de produto - AIVEL

## Identidade

- Nome: AIVEL
- Público inicial: estudantes do ensino médio, universitários e candidatos a
  concursos.
- Proposta: converter materiais de estudo em quizzes personalizados.
- Tom visual: educativo, confiável e estimulante.

## Identidade visual inicial

- Azul profundo: confiança e concentração.
- Azul claro: navegação e elementos informativos.
- Verde: respostas corretas e progresso positivo.
- Vermelho: respostas incorretas e alertas.
- Fundo claro com tipografia legível.
- O estilo visual final deverá ser aprovado por protótipo antes da implementação
  avançada do frontend.

## Fluxos principais

1. Cadastro ou login.
2. Seleção de documento.
3. Configuração da quantidade de questões.
4. Processamento pelo serviço de IA.
5. Visualização do quiz gerado.
6. Escolha entre privado ou público.
7. Nova tentativa com ordem aleatória.
8. Resposta às questões.
9. Resultado, gabarito e PDF de correção.
10. Consulta ao dashboard e à biblioteca.

## Limites iniciais dos arquivos

- Tamanho máximo: 20 MB por arquivo.
- Máximo inicial: 100 páginas para PDF.
- Máximo inicial: 200 planilhas, células ou slides apenas como limite de
  processamento, a serem ajustados após testes.
- Extensões suportadas na primeira versão: PDF, DOCX, XLSX e PPTX.
- Arquivos vazios, protegidos, corrompidos ou sem texto suficiente serão
  rejeitados ou sinalizados pelo serviço de IA.
- A quantidade solicitada não será completada com perguntas inventadas.

## Pontuação

- Fórmula: `nota = acertos / total_questoes * 100`.
- Resultado arredondado para duas casas decimais.
- A correção será feita no backend usando o gabarito persistido.
- Pontos acumulados representarão a soma das notas das tentativas.
- Média geral será calculada separadamente dos pontos acumulados.

## Tempo de estudo

- O tempo será contado somente durante sessões válidas de quiz.
- Uma sessão começa ao iniciar uma tentativa.
- Eventos de atividade são enviados periodicamente.
- Sessão abandonada será encerrada após 15 minutos de inatividade.
- Sessões simultâneas para o mesmo usuário não serão acumuladas duas vezes.
- Menos de 24 horas: exibir horas e minutos.
- 24 horas ou mais: exibir dias completos e horas restantes.

## Privacidade e comunidade

- Documentos são privados por padrão.
- Um quiz somente aparece na comunidade após publicação explícita.
- A publicação não distribui automaticamente o documento original.
- O usuário declara que possui autorização para compartilhar o conteúdo do quiz.
- O proprietário pode retirar uma publicação da comunidade.
- Quizzes privados são acessíveis apenas ao proprietário.
- Usuários podem denunciar quizzes inadequados.
- Conteúdo denunciado pode ser removido após revisão.

