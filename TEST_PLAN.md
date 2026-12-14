# Plano de validação
Conferir 39 IDs únicos e SHA-256 do literal JSON UTF-8 atribuído a const tests no index.html (3f4b1b63a6d2700981ab7ee0cc4613141cd53b3fbc1fd747d98db7a9ce48b0b5). Se o HTML independente for recuperado, comparar cada ID, objetivo, procedimento e critério. Registrar divergências sem sobrescrever o material.
Em HTTPS no subdiretório, testar com dados sintéticos tema, seleção explícita, histórico, recarga offline, anexos, falta de espaço, backup íntegro e corrompido, troca de versão e builds. Conferir igualdade antes e depois de restaurar. Uma falha deve preservar o estado anterior.
Repetir no Android instalado, incluindo fechamento e reabertura em modo avião. Separar resultados de navegador e aparelho. Registrar evidências somente em ambiente privado.

## Execução automatizada em 14/12/2026
Na raiz, executar `node verificar-matriz.mjs` e `python validar.py` com Playwright e Chromium instalados. O segundo cria um servidor de loopback em subdiretório em uma cópia temporária. Usa perfil descartável e imagens dos ícones. Chromium em Linux, janela de 360 × 800. Resultados satisfatórios nos ensaios abaixo.

- Matriz SHA-256 idêntica ao ZIP e 39 IDs únicos.
- Tema, abas sem transbordamento inicial, recarga offline, seleção explícita, imagens múltiplas, reteste e percentual.
- Defeito revisado na segunda build, severidade e separação dos resultados.
- TXT, restauração legada, rejeição por hash incorreto e reexportação idêntica após recarga.
- Falha simulada de escrita, cache v3 atualizado para v4 em cópia temporária, conflito entre abas e migração sem duplicação.

## Pendências físicas
No OnePlus, instalar pelo Chrome e verificar abertura independente. Com dados fictícios, fechar, ativar modo avião e reabrir. Comparar histórico e imagens antes e depois de reiniciar e atualizar. Exportar JSON e restaurar em perfil de teste. Conferir contagens, conteúdo e imagens. Medir capacidade com capturas progressivamente maiores e observar memória na exportação. Registrar limitações e evidências em armazenamento privado. Não limpar o perfil de uso real para este ensaio.
