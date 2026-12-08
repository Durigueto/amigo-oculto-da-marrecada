# 🦆 Amigo Oculto da Marrecada

Aplicação web em **Vue 3 + TypeScript + Vuetify 4 + Supabase** para realizar sorteios de amigo oculto com garantia matemática de bijeção sem auto-sorteio (*derangement*) e links individuais protegidos por PIN de 4 dígitos.

## Garantias do Sorteio

- **Ninguém tira a si mesmo:** validado pelo algoritmo de *derangement* (amostragem por rejeição de Fisher–Yates com CSPRNG) e pela constraint `CHECK (participant_id <> assigned_friend_id)` no Postgres.
- **Cada pessoa tira apenas uma e todos são sorteados:** garantido por `PRIMARY KEY (participant_id)`, `UNIQUE (draw_id, assigned_friend_id)` e verificação atômica da cardinalidade na transação.
- **Sigilo total (nem o organizador vê):** os pares ficam isolados por políticas **Row Level Security (RLS)** no Supabase e só podem ser lidos mediante o link individual do participante combinado ao seu **PIN de 4 números** (armazenado com hash `bcrypt`).

## Como Rodar Localmente

```powershell
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento
npm run dev

# Executar testes unitários do algoritmo de sorteio
npm run test

# Gerar build de produção com verificação TypeScript
npm run build
```
