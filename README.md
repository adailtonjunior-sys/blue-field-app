# BLUE Field App

Aplicativo de auditoria de execução **RED** inspirado no modelo da Coca-Cola e adaptado ao portfólio **Ambev** de Araraquara/SP. Reúne checklist de gôndola, validade **FEFO**, **Share of Cold**, preços da concorrência, plano de ação (guided selling) e relatório executivo — em um PWA instalável e offline.

## Aplicativo online

- **App (HTTPS, instalável no celular):** https://adailtonjunior-sys.github.io/blue-field-app/
- **Código-fonte:** https://github.com/adailtonjunior-sys/blue-field-app

### Instalar no celular

- **Android (Chrome):** abra o link acima → menu ⋮ → *Instalar aplicativo* (ou *Adicionar à tela inicial*).
- **iPhone (Safari):** abra o link → botão Compartilhar → *Adicionar à Tela de Início*.

Após a primeira carga o app funciona offline e os dados ficam salvos no aparelho.


## Conteúdo

- **71 SKUs Ambev** extraídos de `tabela_skus_ambev_araraquara.xlsx` (59 marcados como foco RED).
- **5 pontos de venda**: Supermercado 14, Grick, Jaú Serve, Assaí Atacadista e Atacadão.
- **Metodologia do dossiê Blue**: IEP, TRP, IVC, margem/GMROI, FEFO ≤ 30 dias, Share of Cold e guided selling.
- **4 etapas de auditoria**: Presença → Preço & Validade → Geladeira/Fotos/Concorrência → Resumo.
- **Relatório executivo** com evolução do IEP, rupturas, validade crítica, preços fora da faixa e plano de ação; exportação CSV, backup JSON, compartilhamento e impressão/PDF.

## Como abrir no computador

Requer apenas Python 3 (sem instalar pacotes).

```bat
Abrir App.bat
```

ou, no terminal:

```bash
python serve.py 8000
```

Depois acesse **http://localhost:8000**.

> Abrir `index.html` com duplo clique funciona para navegar, mas o service worker (offline/instalação) só é ativado quando servido por HTTP/HTTPS. Use o `serve.py`.

## Como usar no celular

1. No computador, rode `python serve.py 8000 0.0.0.0`.
2. O terminal mostra o endereço de rede, por exemplo `http://192.168.0.10:8000`.
3. Conecte o celular na **mesma rede Wi-Fi** e abra esse endereço no Chrome (Android) ou Safari (iPhone).
4. Instale:
   - **Android/Chrome**: menu ⋮ → *Instalar aplicativo* / *Adicionar à tela inicial*.
   - **iPhone/Safari**: botão Compartilhar → *Adicionar à Tela de Início*.
5. O app passa a abrir em tela cheia e funciona offline após a primeira carga.

> Para instalar fora da rede local é necessário publicar em um endereço **HTTPS** (veja abaixo).

## Publicar online (HTTPS)

O app é 100% estático (HTML/CSS/JS) — basta enviar a pasta para qualquer hospedagem gratuita:

- **Netlify Drop**: https://app.netlify.com/drop — arraste a pasta inteira.
- **Vercel**: `vercel` na pasta (requer conta).
- **GitHub Pages**: envie os arquivos para um repositório e ative Pages em *Settings → Pages*.
- **Cloudflare Pages**: arraste a pasta no painel.

Depois de publicado, abra o link HTTPS no celular e use “Adicionar à tela inicial”. O app funciona offline e os dados ficam salvos no próprio aparelho (localStorage).

## Dados e privacidade

- Tudo é salvo **localmente no dispositivo** (`localStorage`, chave `blue_field_app_v1`). Nada é enviado a servidores.
- As 5 lojas começam com uma **amostra de demonstração** (banner visível). Use **Ajustes → Zerar todas as auditorias** para iniciar checklists em branco.
- **Ajustes → Backup** exporta um JSON com todas as auditorias; **Restaurar** reimporta o arquivo.

## Estrutura

```
index.html               App shell (sidebar, topbar, abas mobile)
manifest.webmanifest     Metadados do PWA (instalação)
sw.js                    Service worker (offline)
serve.py                 Servidor estático local
Abrir App.bat            Atalho para Windows
assets/data.js           71 SKUs, categorias e lojas
assets/core.js           Estado, persistência, KPIs e recomendações
assets/ui-home.js        Dashboard, lojas e metodologia
assets/ui-audit.js       Etapas 1–2 (presença, preço/FEFO)
assets/ui-audit2.js      Etapas 3–4 (geladeira, fotos, resumo)
assets/ui-catalog.js     Catálogo e relatório executivo
assets/sheets.js         Modais, ajustes, exportação e fotos
assets/boot.js           Router, eventos e instalação
assets/styles.css        Design system responsivo
icons/                   Ícones do PWA
```

## Indicadores

| KPI | Fórmula | Meta |
| --- | --- | --- |
| **IEP** | (critérios RED atendidos / total auditado) × 100 | ≥ 90% |
| **TRP** | (SKUs foco ausentes / mix ideal) × 100 | ≤ 3% |
| **IVC** | (SKUs ≤30d rebaixados e/ou gelados / total ≤30d) × 100 | 100% |
| **Margem** | média de (praticado − fábrica) / praticado | conforme categoria |
| **Share of Cold** | espaço gelado Ambev / espaço gelado total | ≥ 60% |

---

Consultoria Blue · BLUE Execution Audit · v1.0.0
