# Avaliação Imobiliária Inteligente

Este projeto é uma página de avaliação de imóveis com frontend e backend para integrar APIs de portais imobiliários.

## Como usar

1. Instale dependências:

```bash
npm install
```

2. Defina os endpoints das APIs dos portais imobiliários na variável de ambiente:

```bash
set DF_IMOVEIS_API_URL=https://api.exemplo.com/df-imoveis
set DF_IMOVEIS_API_KEY=seu_token
```

Repita para os outros portais:
- `WIMOVEIS_API_URL`
- `WIMOVEIS_API_KEY`
- `ZAP_IMOVEIS_API_URL`
- `ZAP_IMOVEIS_API_KEY`
- `VIVA_REAL_API_URL`
- `VIVA_REAL_API_KEY`
- `OLX_IMOVEIS_API_URL`
- `OLX_IMOVEIS_API_KEY`

3. Inicie o servidor:

```bash
npm start
```

4. Abra no navegador:

```bash
http://localhost:3000
```

## Estrutura

- `index.html` — interface do formulário de avaliação e resultados.
- `style.css` — design responsivo inspirado em plataformas imobiliárias premium.
- `script.js` — envia dados ao backend e exibe a avaliação real.
- `server.js` — implementa a rota `/api/valuation` e integra APIs de portais.

## Observações

- Se nenhuma API estiver configurada, o servidor retorna um fallback de demonstração.
- Para usar dados reais, cada portal deve expor um endpoint JSON compatível ou você deve adaptar `server.js` para normalizar o retorno.
