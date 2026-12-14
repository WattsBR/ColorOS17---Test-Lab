# ColorOS 17 · Test Lab

PWA em português para registrar homologações no OnePlus 12. Candidata local 0.2.0-rc.2. Não há conta, servidor de dados ou sincronização.

## Uso
1. Abra via HTTPS no Chrome e aguarde “Disponível offline”. Use o menu do Chrome para instalar. Feche todas as janelas da aplicação antes de abrir uma atualização.
2. Escolha F4 para experimentos ou F5 para resultados oficiais. A fase selecionada permanece após reabrir. Confira a build. O botão + Build adiciona uma versão ao histórico em ordem de cadastro. A última cadastrada abre por padrão.
3. Em Testes, escolha um resultado e registre medições e imagens. Para continuar depois, salve como Em execução. Retestes acrescentam registros. Campos em edição não são salvos automaticamente.
4. Em Defeitos, registre ocorrências anteriores primeiro, com seu ID. Depois use o ID automático. Reabra uma ocorrência para registrar cada revisão ou reteste na build ativa.
5. Em Dados, exporte o JSON antes de atualizações e após cada sessão. Guarde-o fora do navegador em local privado. Restaurar um JSON da rc.2 substitui as duas fases. Arquivos da rc.1 e anteriores substituem somente F4. O relatório cobre somente a fase ativa. O TXT é uma síntese para leitura, sem os anexos binários.

## Publicação
Conferir os arquivos públicos antes de enviar alterações autorizadas. O site usa main e raiz em Settings → Pages → Deploy from a branch. Verificar https://wattsbr.github.io/ColorOS17---Test-Lab/ e manifesto, ícones, instalação e reabertura sem rede. Não colocar backups, relatos pessoais, evidências ou relatórios no Git. Abrir index.html diretamente pelo gerenciador de arquivos não instala a PWA.

## Atualização
A primeira abertura da rc.2 coloca os dados anteriores em F4. F5 começa com a build de referência e zero execuções. Não duplique registros para migrar. Exporte um backup antes de mudar de versão. A rc.1 não lê backups da rc.2. Abra com rede, salve o trabalho, feche todas as janelas e abas do Test Lab e reabra pelo ícone. Confira a versão no rodapé. Não desinstale nem limpe o armazenamento.
