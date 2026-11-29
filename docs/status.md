# 현재 상태 및 다음 할 일 (Status)

- **최종 갱신**: 2026-11-29
- **현재 단계**: **Phase 0 완료 (기획·아키텍처·기본템 매트릭스 확정)** → **Phase 1 준비 (Next.js PWA + DB 스캐폴딩)**

---

## 1. 지금까지 완료된 것

- [x] 제품 비전 및 4대 핵심 기능 정의 ([product/concept.md](product/concept.md))
  - 체형·취향 프로필 / 사진 자동 라벨링 옷장 DB / '살까 말까' 구매 전 판독기 / 기본템 빈틈 진단 및 추천
- [x] 프로젝트 이름 확정: **`Staple` (`스테이플`)** ([product/naming.md](product/naming.md))
- [x] 핵심 기술·비즈니스 의사결정 5건 기록 ([adr/README.md](adr/README.md))
  - 기본기 우선주의(0001), Next.js PWA(0002), 멀티유저 `user_id` 격리 스키마(0003), Gemini API + 전체 옷장 스냅샷 주입(0004), 문서 우선 인수인계 체계(0005)
- [x] 남성(22종)·여성(25종) 타임리스 기본템 매트릭스 v1 수립 ([product/essentials-matrix.md](product/essentials-matrix.md))
- [x] `/Users/a1234/workspace/staple` 저장소 생성 및 Git 초기화

---

## 2. 사람이 준비하거나 결정할 일 (Action Needed)

1. **Google AI Studio API 키 준비 (`GEMINI_API_KEY`)**:
   - [Google AI Studio](https://aistudio.google.com/)에서 무료 티어 API 키 발급 또는 Google AI Pro 구독자의 월 $10 크레딧 연결 (실제 AI 호출 구현 단계에서 `.env.local`에 주입)
2. **Supabase 프로젝트 생성 여부 확인**:
   - 새 Supabase 프로젝트(무료 티어)를 하나 파서 연결할지, 초기 UI 프로토타이핑 동안 로컬 Mock 저장소 어댑터로 먼저 화면 흐름부터 검증할지 선택
3. **열려 있는 설계 질문 확인**:
   - [docs/README.md](README.md)의 "결정 필요" 항목(인증 방식, 이미지 리사이즈/누끼 여부) 방향 확인

---

## 3. 다음 작업 순서 (Next Steps — Phase 1 MVP)

새로운 세션이나 다른 AI가 이어받을 경우 아래 순서대로 제안·진행한다.

1. **Step 1 — Next.js (App Router, TypeScript, Tailwind CSS) + PWA 기본 골격 세팅**
   - 모바일 하단 탭 네비게이션 (`내 옷장` / `살까 말까 판독` / `옷 등록(+)` / `기본기·추천` / `내 체형 프로필`)
   - `manifest.webmanifest` 및 모바일 뷰포트 최적화
2. **Step 2 — 도메인 타입 및 기본템 매트릭스 상수 모듈화**
   - `docs/product/essentials-matrix.md`의 남녀 Tier 1·2 슬롯을 TypeScript 데이터(`src/data/essentials-matrix.ts`)와 스키마(Zod)로 코드화
3. **Step 3 — AI 어댑터 및 Gemini 멀티모달 프롬프트 구현**
   - ① 옷 사진 → 구조화된 라벨 JSON 추출 API
   - ② 구매 후보 사진 + 프로필 + 전체 옷장 JSON → 추천/중복/코디 판독 API
   - ③ 프로필 + 전체 옷장 JSON + 기본템 매트릭스 → 빈틈 진단 및 체형 맞춤 소재·아이템 추천 API
4. **Step 4 — Supabase 연동 (`profiles`, `garments`, `purchase_checks` 테이블 + Private Storage + RLS)**
