# ADR 0006: Regras do E14 como funções puras e invalidação seletiva

- Status: decisão de implementação do M2, submetida a validação

## Decisão

- Regras V-E14-01 a V-E14-16, critérios C01 a C06 e comandos vivem em `src/domain/e14` (sem React nem navegador); a interface só chama `run(command)`.
- Alteração de conteúdo de uma linha incrementa a revisão da linha e a devolve a rascunho. Revisão do entregável e conclusão guardam uma "base" (strings derivadas) e são invalidadas quando a base muda. Exames são invalidados por linha ou evidência afetada, e o histórico permanece identificável.
- V-E14-10 é aviso na linha, mas impede conclusão `supported_in_example` (V-E14-12). V-E14-08 impede registrar. Qualquer exame atual que não seja `supported_in_example` mantém C03 pendente.
- Omissão de texto obrigatório reutiliza V-E14-06; excesso de limite usa V-E14-15; erros de estado usam o código interno `E14-STATE`.
- `catalogVersion` 0.2.0-m2; `methodologyVersion` e `rulesVersion` permanecem 0.1 (provisórios, aguardam definição).

## Pontos para aprovação

Os itens acima que preenchem lacunas da especificação (mensagens de omissão, `E14-STATE`, política de C03) precisam de confirmação do responsável pela especificação.
