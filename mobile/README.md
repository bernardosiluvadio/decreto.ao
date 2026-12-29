# DECRETO Mobile

Aplicação React Native + Expo para Android e iOS, ligada ao motor jurídico já utilizado pelo website.

## Configuração

1. Instalar Node.js LTS.
2. Entrar em `mobile/` e executar `npm install`.
3. Copiar `.env.example` para `.env`.
4. Preencher `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com os mesmos valores públicos usados pelo website (`VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`).
5. Nunca usar `service_role`, tokens privados ou segredos em variáveis `EXPO_PUBLIC_*`.

## Motor jurídico

A aplicação utiliza a sessão anónima Supabase e invoca a Edge Function existente `decreto-legal-engine`, enviando `{ query, history: [] }`. A resposta esperada mantém o contrato do cliente web: `answer`, `sources`, `aiConfigured`, `aiInvoked` e `sourceCount`.

A aplicação não implementa registo de contas por e-mail/palavra-passe porque esse fluxo não existe no cliente web validado. O acesso de consulta segue o modelo anónimo já usado pelo website.

## Desenvolvimento e validação

```bash
npm install
npm run typecheck
npm run doctor
npx expo start
```

## Builds EAS

```bash
npx eas-cli build --platform android --profile preview
npx eas-cli build --platform ios --profile preview
```

A criação de builds requer uma conta Expo/EAS. A distribuição iOS e a publicação nas lojas exigem credenciais e contas de programador próprias.
