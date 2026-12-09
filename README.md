# bus-schedule

Mostra o próximo ônibus saindo do TICEN (Florianópolis) nos próximos 30 minutos,
para as linhas 0392, 7631, 0763, 7632 (+ 131) e 0039 da Insular/Estrela.

## Como funciona

- `src/lib/parse-schedule.ts`: lê as páginas (Excel exportado em HTML, windows-1252) e extrai só a
  seção **Partidas do TICEN (Volta)**, separando Dias úteis / Sábados / Domingos pelo `colspan` do cabeçalho.
- `src/utils/departures.ts`: janela de 30 min (inclusiva), regra da Zenaide (K/KR antes das 20h descartados),
  virada da meia-noite e prioridade no empate (Forquilhinha, Los Angeles, Forquilhas).
- Horários depois da meia-noite aparecem no site como `24.00`, `24.30` no fim da coluna do dia anterior;
  o parser mantém `24:xx` e a lógica considera o dia de serviço anterior.
- Tudo é calculado em `America/Sao_Paulo`, independente do fuso do servidor.
- A página busca os horários no servidor com cache de 12h. Se o site falhar, usa `data/schedules.json`
  e mostra um aviso com a data do snapshot.

## Comandos

```bash
npm run dev               # desenvolvimento
npm test                  # testes (Vitest, rodando em UTC)
npm run update-schedules  # atualiza data/schedules.json (commitar depois)
```

Em ambientes com proxy, o fetch do Node precisa de `NODE_USE_ENV_PROXY=1`.

## Feriados

Por enquanto o tipo de dia vem só do dia da semana. Para tratar feriados como domingo,
alterar `getDayType()` em `src/utils/time.ts`.

## PWA

Ícones gerados a partir de `assets/icon-source.png` com `python3 scripts/generate-icons.py`
(requer Pillow e numpy). No Android: Chrome → menu → "Adicionar à tela inicial".
