# Defeitos
Manter em armazenamento privado ID único, título, descrição, ambiente e build, reprodução, esperado, observado, evidências, frequência, severidade, prioridade, status e histórico datado dos retestes. Investigar causas e limitações antes de atribuir falha ao sistema. Preservar execuções anteriores.

Use o ID anterior quando conhecido. Para novos registros, o aplicativo gera o próximo número a partir do maior ID armazenado. A investigação pode começar com frequência desconhecida, severidade e prioridade a definir. Registrar explicitamente a incerteza nos campos. Cada reteste preserva a versão anterior e suas imagens. A classificação da ocorrência não altera o resultado de um teste automaticamente.

Na rc.2, consultar e retestar cada ocorrência na fase em que foi criada. O mesmo ID pode existir separadamente em F4 e F5.
