# 문서 안내

이 저장소는 코드만큼 문서를 중요하게 다룬다. 기획, 기술 결정, 도메인 기준(기본템 매트릭스)이 바뀌면 같은 커밋에서 문서도 함께 고친다.

## 목록

| 문서 | 내용 |
|---|---|
| [status.md](status.md) | **지금 상태, 사람이 할 일, 다음 작업.** 새로 이어받으면 여기부터 읽는다 |
| [product/concept.md](product/concept.md) | 무엇을, 누구에게, 왜. 4대 핵심 기능과 데이터 모델 초안, 하지 않을 것 |
| [product/naming.md](product/naming.md) | 이름 결정 배경 (`Staple` / `스테이플`) |
| [product/essentials-matrix.md](product/essentials-matrix.md) | 남성·여성 타임리스 기본템 매트릭스 (Tier 1·2 슬롯, 컬러, 소재 기준) |
| [adr/README.md](adr/README.md) | 의사결정 기록(ADR). 개발·비즈니스·제품 결정 모두 포함 |
| [journal.md](journal.md) | 날짜별 진행 기록 |

## 결정 필요 (열려 있는 질문)

결정하면 ADR로 옮기고 여기서 지운다.

1. ~~이름~~: **`Staple` (`스테이플`)** 확정. ([naming.md](product/naming.md))
2. ~~플랫폼~~: 모바일 퍼스트 Next.js PWA 확정. ([ADR 0002](adr/0002-nextjs-pwa.md))
3. **초기 인증 방식 (Supabase Auth)**:
   - 선택지 A: 처음부터 Google 소셜 로그인으로 간편 가입·로그인 (`hankkeut`과 동일 패턴, 멀티유저 즉시 대응)
   - 선택지 B: 매직링크(이메일) 또는 패스워드 로그인 병행
4. **옷 사진 보관 및 배경 처리 수준**:
   - 선택지 A: 원본 사진을 모바일 브라우저에서 적정 해상도(예: 장변 1280px, WebP/JPEG)로 리사이즈 후 Private Storage에 그대로 저장 (가장 빠르고 유지비 0원)
   - 선택지 B: 클라이언트/서버 배경 제거(누끼) 후 저장 (깔끔하지만 처리 지연·추가 라이브러리 필요)
5. **AI 공통 규칙의 글로벌 승격 여부**:
   - 문서 우선주의(`docs/status.md`, `docs/adr/`, `docs/journal.md`) 등 도메인 무관 공통 규칙을 로컬 글로벌 설정(`~/.gemini/config/`, `~/.claude/`)으로 올리고 프로젝트 `AGENTS.md`는 도메인 특화 내용만 슬림하게 유지할지 결정.
