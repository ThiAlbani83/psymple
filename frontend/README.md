# Psymple

Aplicação React para gestão de consultório psicológico.

## Desenvolvimento

1. Copie `.env.example` para `.env`.
2. Preencha `VITE_CLERK_PUBLISHABLE_KEY` com a Publishable Key da aplicação Clerk.
3. Execute `npm install`.
4. Execute `npm run dev`.

A tela de autenticação usa o Clerk e exibe os provedores habilitados no Dashboard, incluindo Google. O frontend envia apenas a Publishable Key; chaves secretas nunca devem começar com `VITE_` ou ser incluídas no código cliente.

O frontend já protege suas rotas com a sessão do Clerk. O backend ainda deve validar o token de sessão em cada requisição e autorizar o acesso aos dados pelo usuário autenticado.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
