# Photo Card Editor (SvelteKit)

카드 에디터로 이미지, 글자 등을 캔버스에 배치하고 편집할 수 있는 웹 편집기입니다. 인스타그램/갤럭시 포토 에디터처럼 직관적인 조작형 UI를 목표로 합니다.

예상 사용처: 카드뉴스, 이벤트/홍보 이미지, 배너 등 시각물 제작

—

## 주요 기능

- 캔버스 카드 사이즈 설정(예: 1:1, 4:5, 9:16)
- 이미지/스티커 추가, 이동/회전/크기 조절
- 텍스트 추가 및 스타일 편집(폰트, 크기, 색상 등)
- 레이어 관리(선택, 순서 조정 예정)
- 작업 히스토리(Undo/Redo 예정)
- PNG/JPG로 내보내기(예정)

—

## 빠른 시작

이 프로젝트는 SvelteKit + Svelte 5, Tailwind CSS 4, Fabric.js를 사용합니다. 패키지 관리는 pnpm을 권장합니다.

1) 의존성 설치
```sh
pnpm install
```

2) 개발 서버 실행
```sh
pnpm dev
# 또는
pnpm dev -- --open
```

3) 타입/구성 점검(선택)
```sh
pnpm check
```

—

## 빌드 & 프리뷰

```sh
pnpm build
pnpm preview
```

Vercel 등에 배포하려면 SvelteKit 어댑터가 필요합니다. 본 프로젝트는 `@sveltejs/adapter-vercel`를 포함하고 있습니다.

—

## 기술 스택

- Framework: SvelteKit (Svelte 5)
- Canvas: Fabric.js
- UI: Tailwind CSS 4, shadcn-svelte 컴포넌트(및 bits-ui), lucide 아이콘
- 번들러: Vite
- 언어: TypeScript

—

## 폴더 구조(요약)

```
src/
  lib/
    components/
      editor/            # 에디터 관련 컴포넌트 (CanvasArea 등)
      ui/                # 공용 UI 컴포넌트
  routes/
    layout.css           # 전역 스타일
```

자세한 기획/구현 가이드는 `prd.md`를 참고하세요.

—

## 스크립트

```json
{
  "dev": "vite dev",
  "build": "vite build",
  "preview": "vite preview",
  "prepare": "svelte-kit sync || echo ''",
  "check": "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json",
  "check:watch": "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json --watch"
}
```

—

## 로드맵(요약)

- MVP: 이미지/텍스트 추가, 이동/변형, 기본 다운로드
- 고도화: 폰트/컬러 피커 UI, 필터, 모바일 제스처 최적화
- 고급: 레이어 순서 변경, Undo/Redo, 프로젝트 저장/불러오기(JSON)

—

## 라이선스

사내/개인 용도에 맞게 자유롭게 수정해 사용하세요. 외부 라이브러리는 각 라이선스를 따릅니다.
