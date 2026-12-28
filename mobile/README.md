# DECRETO Mobile

Aplicação React Native + Expo para Android e iOS.

## Desenvolvimento

1. Instalar Node.js LTS.
2. Entrar nesta pasta: `cd mobile`.
3. Instalar dependências: `npm install`.
4. Copiar `.env.example` para `.env` e confirmar a URL pública da API.
5. Iniciar: `npx expo start`.

## Estado desta fundação

- Base Expo Router e TypeScript criada.
- Identidade visual DECRETO aplicada: bordô, castanho, dourado e branco-creme.
- Primeiro ecrã de entrada e criação de conta desenhado.
- Preparação Android e iOS incluída.

## Integrações ainda pendentes

A autenticação e os pedidos jurídicos não devem ser ligados até se confirmar o contrato real dos endpoints do backend DECRETO. Não colocar chaves privadas em variáveis `EXPO_PUBLIC_*`. O backend actual deve continuar a ser a fonte de verdade para autenticação, pesquisa, diplomas e dados.

## Builds

Depois de configurar os identificadores de loja e credenciais de assinatura, configurar EAS Build para Android e iOS. A publicação exige validação em dispositivos reais e contas de programador das respectivas lojas.
