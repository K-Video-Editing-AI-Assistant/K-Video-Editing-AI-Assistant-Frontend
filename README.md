# K-Video Editing AI Assistant Frontend

React + TypeScript + Vite 기반 영상 편집 어시스턴트입니다.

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


## 실행

```sh
npm install
npm run dev
```

`VITE_API_BASE_URL`의 기본값은 `https://api.video-assistant.kro.kr`입니다. 다른 서버를 사용하려면 `.env.example`을 `.env.local`로 복사하고 값을 변경합니다. 프론트의 Origin을 백엔드 CORS 허용 목록에 등록해야 합니다.

Vercel Preview에서는 프리뷰 주소의 `/api/*`로 요청하고, `vercel.json`이 백엔드 HTTPS 주소로 전달합니다. Vercel에서 시스템 환경 변수 자동 노출을 껐다면 Preview 환경의 `VITE_API_BASE_URL`에 `/`를 설정합니다.

## 검증

```sh
npm run build
npm run lint
npm run test:api
```

`test:api`는 네트워크 요청을 모의 처리해 multipart 파일, 공통 응답·오류, 폴링 완료/실패/취소, 추천 요청, 편집 순서·시간 정밀도, 파일 다운로드와 상태 초기화를 검증합니다. 실제 서버의 AI·FFmpeg 처리 및 CORS는 프론트엔드와 백엔드를 함께 띄워 확인합니다.

## API 흐름

1. **01 업로드**에서 MP4 파일을 `POST /api/videos`로 보내고 `videoId`와 `jobId`를 저장합니다.
2. **02 분석**에서 `GET /api/jobs/{jobId}`로 상태를 조회합니다. 성공하면 장면 찾기로 이동합니다.
3. **03 장면 찾기**에서 선택한 주제 예시 또는 직접 입력한 요청과 목표 길이를 `POST /api/videos/{videoId}/recommendations`에 보냅니다. 구간이 있으면 바로 편집으로 이동합니다.
4. **04 편집**에서 `GET /api/videos/{videoId}/transcript`로 자막을 조회합니다. 영상 만들기를 누르면 편집 구간 순서와 자막 설정을 `POST /api/videos/{videoId}/renders`에 전달하고, 완료된 작업의 `resultRef`를 `renderId`로 사용합니다.
5. **05 다운로드**에서 `GET /api/videos/{videoId}/renders/{renderId}`의 `fileUrl`로 결과를 재생하고, `download=true`로 파일을 저장합니다.

현재 렌더 API는 자막 문구와 `basic`, `bold`, `box` 중 하나의 스타일을 지원합니다. 글꼴·크기·템플릿·제목은 편집 미리보기에 적용됩니다.

현재 상태는 메모리에 보관되므로 새로고침하면 업로드 화면으로 돌아갑니다. 서버 작업 취소 API가 없어 생성 중에는 완료를 기다립니다. 조회 실패 후 같은 편집 내용으로 다시 시도하면 해당 화면에 남아 있는 작업 ID를 재조회합니다.

## PR 적용 순서

#9 → #11 → #13 → #15 → #17 → #19 → #21 → #23 순서입니다. 각 후속 PR은 앞 PR의 브랜치를 base로 사용합니다. 앞 PR을 main으로 병합한 뒤 다음 PR의 base를 main으로 바꿔 순차 병합할 수 있습니다. main은 자동 병합하지 않았습니다.
