# SalaSense Dashboard

Dashboard estático para visualizar dados do projeto SalaSense.

## Como usar

1. Abra `index.html` no navegador.
2. Clique em **Carregar dados de exemplo** ou selecione um arquivo CSV.
3. Use os filtros de sala e classificação.
4. Analise cards, gráficos, recomendações e tabela.

## CSV esperado

O dashboard aceita um CSV com estas colunas:

```csv
tempo_ms,sala,temperatura,umidade,pressao,luminosidade,ruido,indice,classificacao,recomendacao
```

A coluna `sala` é opcional. Se ela não existir, o sistema usa `Sala 1`.

## Observação

Este dashboard não depende de internet e não usa bibliotecas externas.
Os gráficos são desenhados com HTML Canvas e JavaScript puro.
