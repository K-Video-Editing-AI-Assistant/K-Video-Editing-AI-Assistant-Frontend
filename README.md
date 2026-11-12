# React + TypeScript + Vite

## Vercel 배포

1. Vercel에서 **Add New → Project**를 선택하고 이 GitHub 레포지토리를 Import합니다.
2. 아래 설정을 확인한 후 Deploy합니다. 빌드 설정은 루트의 `vercel.json`에도 정의되어 있습니다.

| 항목             | 값                     |
| ---------------- | ---------------------- |
| Framework Preset | Vite                   |
| Root Directory   | `./` (레포지토리 루트) |
| Build Command    | `npm run build`        |
| Output Directory | `dist`                 |
| Install Command  | 기본값 (npm 자동 감지) |

현재 코드에서 사용하는 환경 변수는 없습니다. 백엔드 API 연결 시 필요한 환경 변수를 추가합니다.

배포 후 `/upload`, `/analysis`, `/request`, `/segments`에 직접 접속하거나 새로고침해 화면이 열리는지 확인합니다.
`vercel.json`의 rewrite는 각 경로에서 `index.html`을 제공해 React Router가 화면을 표시하도록 합니다.

Git 연동 후 Production Branch는 Vercel 프로젝트 설정에서 `main`인지 확인합니다.
연동된 저장소의 변경 사항은 Vercel의 Git 배포 설정에 따라 자동 배포됩니다.

로컬에서 배포용 빌드를 확인하려면 다음 명령어를 실행합니다.

```bash
npm run build
npm run preview
```

공식 문서: [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
