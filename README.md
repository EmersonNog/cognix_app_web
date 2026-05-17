# Cognix Web App

Versao web do Cognix criada com Next.js, React, TypeScript e Tailwind CSS.

## Scripts

```bash
npm run dev
npm run lint
npm run build
```

## Arquitetura

O projeto usa uma organizacao por modulos com separacao inspirada em MVC.

### `app/`

Camada de roteamento do Next.js. Os arquivos `page.tsx` e `layout.tsx` devem ser finos e delegar renderizacao para controllers ou views.

### `src/modules/<module>/model`

Dados, tipos, parsers, normalizadores, acesso a API, constantes e contratos do modulo.

Exemplos:

- `training-types.ts`: contratos do modulo de treino
- `training-parsers.ts`: conversao da resposta da API para o formato usado pela tela
- `training-session-state.ts`: estado e reducer da sessao de treino
- `profile-normalizers.ts`: normalizacao do payload de perfil compartilhada entre dashboard, perfil e desempenho

### `src/modules/<module>/controller`

Orquestracao da tela e regras de interacao.

Exemplos:

- Hooks de formulario
- Handlers de submit
- Estado de UI ligado a comportamento

### `src/modules/<module>/view`

Componentes visuais, telas e estilos do modulo.

Exemplos no modulo `auth`:

- `view/screens`
- `view/components`
- `view/styles`

### `src/shared`

Codigo compartilhado entre modulos. Tambem segue a mesma ideia:

- `shared/model`
- `shared/view`

### `src/types/api.ts`

Arquivo legado de compatibilidade. Novos imports devem vir do `model` do modulo responsavel, por exemplo:

```ts
import type { QuestionItem } from "@/src/modules/training/model/training-types";
import type { ProfileScoreData } from "@/src/modules/profile/model/profile-types";
```

## Estilos

O arquivo `app/globals.css` e apenas o ponto de entrada global.

```css
@import "tailwindcss";
@import "../src/shared/view/styles/global.css";
@import "../src/modules/auth/view/styles/auth.css";
```

Estilos globais ficam em `src/shared/view/styles/global.css`. A interface das telas usa Tailwind direto nos componentes. O arquivo `src/modules/auth/view/styles/auth.css` deve ficar restrito a animacoes e regras que nao sao ergonomicas em utilitarios Tailwind.
