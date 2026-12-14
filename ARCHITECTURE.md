# Arquitetura 0.2.0-rc.1
HTML, CSS e JavaScript sem bibliotecas de execução. A matriz literal fica no index.html e tem hash de referência no teste Node. O Service Worker v3 pré-carrega recursos relativos, serve a versão em cache e aguarda fechamento das abas para ativar a próxima. Incrementar a versão quando os recursos mudarem.

## Dados e recuperação
IndexedDB coloros17-test-lab v1, store lab. O estado inclui builds, execuções, versões de ocorrências, texto legado, tema e imagens Blob. Uma transação readwrite verifica a revisão UUID antes de substituir estado e revisão. A interface só confirma após commit. Uma aba desatualizada deve recarregar. O modelo simplifica a restauração atômica, mas grava o conjunto a cada edição. Medir desempenho com galerias grandes no dispositivo.

Sem estado, importar coloros17tests, labDefects e labTheme do localStorage na mesma origem. Preservar as chaves antigas. Registros legados sem build ficam na referência inicial. Em outra origem, usar JSON. Backup esquema 2 com imagens data URL e SHA-256 do JSON de dados para integridade acidental. Não fornece criptografia nem autenticação. Usar apenas arquivos confiáveis. Exportação integral usa memória proporcional ao tamanho e pode falhar em lotes grandes.

## Indicadores
Última execução por ID e build na ordem de gravação. Sem registro significa pendente. Conclusão = 100 × (aprovados + reprovados + não aplicáveis) / 39, arredondada. Bloqueados, em execução, parciais, indisponíveis e inconclusivos continuam abertos. Defeitos contam uma vez por ID e build, inclusive encerrados. Comparação com a versão anterior na ordem de cadastro.

## Privacidade
Sem envio de resultados ao GitHub. Compartilhar origem com outros sites sob wattsbr.github.io permite acesso ao armazenamento por scripts dessa origem. Subdiretórios não isolam o banco. Evitar capturas sensíveis, revisar os projetos da mesma origem e proteger arquivos exportados. Limpeza ou pressão de armazenamento pode eliminar registros.
