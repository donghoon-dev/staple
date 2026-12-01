/**
 * In-app release notes (`/changelog`). Versioning rules: docs/adr/0009-versioning-and-roadmap.md.
 * Newest first. Must match `package.json` `version` and `CHANGELOG.md` (checked by changelog.test.ts).
 */
export interface ReleaseNote {
  /** SemVer, e.g. "0.1.0". */
  version: string;
  /** Release date, YYYY-MM-DD. */
  date: string;
  title: string;
  /** User-facing changes, one sentence each. */
  items: string[];
  /** Korean translation shown when the UI language is Korean (ADR 0012). */
  ko: { title: string; items: string[] };
}

export const RELEASES: ReleaseNote[] = [
  {
    version: "0.9.2",
    date: "2026-12-01",
    title: "Replace photo, AI re-label, closet search & archive",
    items: [
      "Added Change photo on both garment detail and draft review screens so you can take or pick a replacement photo (with immediate crop & 90° rotate) without deleting the garment.",
      "Added Re-label with AI on saved garments — available in Edit mode and right after replacing a photo — filling fresh AI tags into the edit form for you to review before saving.",
      "Added season filters and free-text search (name, fabric, color, slot, note) to the Closet pieces tab, plus Archive / Restore for out-of-rotation pieces.",
      "Improved Looks usability: tap any card directly in Grid view to edit, customize AI look suggestions before saving, view saved looks containing a garment on its detail page, and automatically clean up outfit references when a garment is deleted.",
      "Refined AI error messages to distinguish rate limits (429), request errors (400), and busy/network errors (503), and fixed Gap & Guide cache refresh after adding a Buy or Pass item to Closet.",
    ],
    ko: {
      title: "사진 변경, AI 다시 분석, 옷장 검색·보관함",
      items: [
        "옷 상세와 태그 검토 화면에 '사진 변경'을 추가해, 옷을 지우고 다시 올리지 않고도 새 사진을 촬영·선택해 바로 자르기·회전 후 교체할 수 있어요.",
        "저장된 옷에서도 'AI 다시 분석'을 지원해요. 사진을 바꾼 직후나 수정 화면에서 새 분석 결과를 불러와 확인 후 저장할 수 있어요.",
        "옷장 '내 옷' 탭에 계절 필터와 검색(이름·소재·색상·메모)을 추가하고, 안 입는 옷을 삭제 없이 제외할 수 있는 보관함 이동·복원 기능을 더했어요.",
        "룩 '모아보기'에서도 카드를 바로 눌러 수정할 수 있고, AI 룩 제안에서 '수정 후 저장'으로 조합을 다듬어 저장할 수 있어요. 옷 상세에서 포함된 룩 확인과 옷 삭제 시 룩 자동 정리도 지원해요.",
        "AI 오류 안내를 한도 초과(429)·요청 오류(400)·서비스 혼잡(503)으로 구분하고, 구매 판단에서 옷장에 추가한 직후 빈칸 가이드가 바로 갱신되도록 보완했어요.",
      ],
    },
  },
  {
    version: "0.9.1",
    date: "2026-11-30",
    title: "Fix AI look suggestions & photo edit labels",
    items: [
      "Simplified the Gemini JSON schema for AI look suggestions so real closets with random garment UUIDs never hit Gemini's constrained-decoding state limit (HTTP 400), while keeping strict server-side closet UUID validation.",
      "Updated photo crop buttons across Closet detail, Review, and Add to reflect both cropping and 90° rotation (Crop & rotate / Edit).",
    ],
    ko: {
      title: "AI 룩 제안 오류 수정 & 사진 편집 문구 정리",
      items: [
        "옷장에 옷이 여러 벌 있을 때 AI 룩 제안이 Gemini JSON 스키마 상태 제한(HTTP 400)에 걸려 실패하던 버그를 수정했어요. 실제 보유 옷 ID 검증은 서버 파서에서 그대로 엄격하게 유지돼요.",
        "옷 상세·검토·추가 화면의 사진 버튼을 회전 기능까지 드러나도록 '자르기 · 회전' / '편집'으로 통일했어요.",
      ],
    },
  },
  {
    version: "0.9.0",
    date: "2026-11-30",
    title: "Saved looks & AI outfit suggestions",
    items: [
      "Added a Looks tab inside Closet so you can assemble and save go-to outfits from your existing pieces in a clean vertical flat-lay board (tops, bottoms, footwear, with outerwear and accessories neatly beside them).",
      "Added a quick 'Pick a look' selector for effortless mornings, Large / Grid views, and season & occasion filters (Daily, Work, Weekend, Smart).",
      "Added AI look suggestions tailored to your body profile and real closet — optionally anchored to any garment (including straight from a garment's detail screen) — with one-tap Save to looks.",
      "Refined Korean copy across the app to a calmer, more consistent editorial tone.",
    ],
    ko: {
      title: "내 룩북 & AI 룩 제안",
      items: [
        "옷장 안에 '룩' 탭을 추가해 가진 옷으로 자주 입는 조합을 직접 저장하고, 상의·하의·신발 세로 플랫레이(아우터·액세서리는 옆 열 자동 배치)로 한눈에 볼 수 있어요.",
        "고민 없이 바로 착장을 고를 수 있는 '한 벌 고르기', 크게/모아보기 전환, 계절·상황(데일리·출근·주말·약속) 필터를 추가했어요.",
        "내 체형과 보유 옷장으로 조합을 제안하는 'AI 룩 제안'과 특정 옷을 꼭 포함한 룩 추천(옷 상세 화면 바로가기 포함), 원탭 '내 룩에 저장'을 지원해요.",
        "'살까 말까'를 '구매 판단'으로 정리하는 등 전반적인 한국어 문구를 더 단정하고 세련된 톤으로 다듬었어요.",
      ],
    },
  },
  {
    version: "0.8.0",
    date: "2026-11-30",
    title: "In-app account deletion & offline shell",
    items: [
      "Added in-app account and data deletion under Profile → Delete account & data, permanently removing your account, profile, personal matrix, garments, photos, and Buy or Pass history.",
      "Added a minimal offline PWA shell (Service Worker) so opening Staple without a connection shows a clean Korean/English offline screen with a Retry button instead of a browser error.",
      "Updated the Privacy Policy (effective 2026-11-30) to document instant in-app account deletion.",
    ],
    ko: {
      title: "앱 내 계정 삭제 & 오프라인 화면",
      items: [
        "프로필 하단에 '계정 및 데이터 삭제' 기능을 추가해 계정, 체형 프로필, 나만의 기본템, 옷·사진, 살까 말까 기록을 앱 안에서 즉시 영구 삭제할 수 있어요.",
        "PWA 오프라인 쉘(Service Worker)을 추가해 지하철 등 오프라인 환경에서 앱을 열어도 깨진 오류 화면 대신 깔끔한 오프라인 안내 화면과 다시 시도 버튼을 보여 드려요.",
        "앱 내 즉시 계정 삭제 안내를 반영해 개인정보 처리방침(시행일 2026-11-30)을 업데이트했어요.",
      ],
    },
  },
  {
    version: "0.7.4",
    date: "2026-11-30",
    title: "Speed & reliability polish",
    items: [
      "Pinned Vercel server functions to Seoul (icn1) to sit right next to Supabase and cut cross-region latency on every tab and action.",
      "Eliminated redundant background draft checks and double Closet refreshes on tab switches, added automatic recovery + failure notices for stalled AI labels, and uploaded up to 3 photos in parallel on Add.",
      "Fixed profile form fields snapping back after saving, kept all tabs fresh after garment/profile changes, optimized Buy or Pass image loading, and preserved the original photo when re-cropping on Buy or Pass.",
      "Improved mobile polish: cached rotated/cropped images (with iOS Safari CORS cache safety), cleaner Korean line wrapping (keep-all), larger language toggle tap targets, and proper back navigation on Privacy & What's new.",
    ],
    ko: {
      title: "속도 개선 & 안정화 패치",
      items: [
        "Vercel 서버 함수 리전을 서울(icn1)로 고정해 Supabase(서울)와의 해외 왕복 지연을 없앴어요.",
        "탭 이동마다 발생하던 불필요한 백그라운드 조회와 옷장 이중 로딩을 제거하고, 라벨링 중단 자동 복구·실패 알림과 옷 추가 시 최대 3장 병렬 업로드를 적용했어요.",
        "프로필 저장 직후 입력값이 예전 값으로 돌아가던 버그와 옷·프로필 변경 시 화면 캐시 누락을 수정하고, 살까 말까 사진 로딩 최적화 및 재자르기 시 원본 보존을 적용했어요.",
        "사진 회전 시 중복 다운로드 제거(iOS Safari 캐시 충돌 방지), 한글 단어 단위 줄바꿈(keep-all), 언어 버튼 터치 영역 확대, 개인정보 처리방침·새 기능 뒤로가기 동선을 개선했어요.",
      ],
    },
  },
  {
    version: "0.7.3",
    date: "2026-11-30",
    title: "Cleaner Gap & Guide layout",
    items: [
      "Split Gap & Guide into two focused tabs — Next buys and Checklist — to cut down scrolling and visual clutter.",
      "Recommendation cards now keep #1 expanded and #2–#4 collapsed into scannable 1-line summaries (tap any card for tailored specs, closet pairings, and Buy or Pass).",
      "Checklist items are now compact 1-line rows with Missing / Owned / All filters, owned garment thumbnails, and tap-to-expand details.",
    ],
    ko: {
      title: "빈칸 가이드 화면 다이어트",
      items: [
        "빈칸 가이드를 '다음 추천'과 '체크리스트' 두 탭으로 나누어 한 화면의 텍스트 부담을 크게 줄였어요.",
        "추천 카드는 1위만 바로 펼치고 2~4위는 핵심 태그만 담긴 1줄 아코디언으로 정리해, 궁금한 항목만 탭해 스펙과 코디를 확인할 수 있어요.",
        "체크리스트는 빠진 것만·보유·전체 필터와 1줄 요약(+ 보유 옷 썸네일)으로 압축했고, 탭하면 상세 스펙과 보유 옷·살까 말까 바로가기가 펼쳐져요.",
      ],
    },
  },
  {
    version: "0.7.2",
    date: "2026-11-30",
    title: "Category-aware tags & 90° photo rotation",
    items: [
      "Footwear and accessories no longer show garment-only Fit and Weight fields across review, detail, edit, and Buy or Pass screens.",
      "Added a 90° rotate button inside the photo cropper so sideways or upside-down flat-lay photos can be fixed right inside Staple.",
    ],
    ko: {
      title: "카테고리별 맞춤 항목 & 사진 90° 회전",
      items: [
        "신발과 액세서리에서는 어색한 '핏'과 '두께' 항목을 숨기고 의류(아우터·상의·하의·스커트/원피스)에만 표시·저장해요.",
        "사진 자르기 화면에 '90° 회전' 버튼을 추가해, 바닥에 놓고 찍다가 옆으로 누운 사진도 앱 안에서 바로 세우고 자를 수 있어요.",
      ],
    },
  },
  {
    version: "0.7.1",
    date: "2026-11-30",
    title: "Crop & review before AI labeling",
    items: [
      "Photos added on Add now stay in a local staging grid until you tap Start AI labeling, so nothing is uploaded or sent to AI by accident.",
      "Crop or remove any photo right from the staging grid (re-cropping always starts from the original uncropped photo), and retry failed uploads in one tap.",
    ],
    ko: {
      title: "옷 추가 전 자르기·확인 후 AI 전송",
      items: [
        "옷 추가 화면에서 사진을 고르면 바로 전송되지 않고 로컬 대기 목록에 먼저 쌓이며, 'AI 태그 시작'을 눌렀을 때만 업로드와 AI 분석이 시작돼요.",
        "여러 장을 한꺼번에 고른 뒤 원하는 사진만 바로 자르거나 제거할 수 있고(다시 자를 때도 원본 기준으로 조절), 업로드에 실패한 사진은 버튼 한 번으로 재시도할 수 있어요.",
      ],
    },
  },
  {
    version: "0.7.0",
    date: "2026-11-30",
    title: "Personal essentials matrix",
    items: [
      "Customize your essentials matrix directly from Gap & Guide: hide standard slots that don't fit your routine, promote Tier 2 staples to Tier 1 priority, or add up to 20 personal staples with your own colors, fabric, and seasons.",
      "Ask the AI matrix assistant in plain language (e.g. remote casual or formal office) for a structured diff proposal, then selectively check and apply only the changes you want.",
      "Custom and promoted slots flow automatically into Gap & Guide progress, personalized recommendations, AI photo labeling, and Buy or Pass — while saved garments always keep their original tags safe.",
    ],
    ko: {
      title: "나만의 기본템 매트릭스",
      items: [
        "빈칸 가이드에서 나만의 기본템을 직접 조정할 수 있어요. 생활과 맞지 않는 표준 슬롯은 숨기고, 자주 입는 2단계 기본템은 1단계로 승격하고, 나만의 기본템을 최대 20개까지 직접 추가할 수 있어요.",
        "AI에게 생활 패턴이나 스타일을 짧게 적으면 숨김·승격·추가 조정안을 구조화된 체크리스트로 제안해 주고, 원하는 항목만 선택해 적용할 수 있어요.",
        "조정한 나만의 기본템은 빈칸 계산, 맞춤 추천, 사진 자동 태그, 살까 말까 판단에 모두 반영되며, 이미 저장된 옷의 태그는 그대로 안전하게 유지돼요.",
      ],
    },
  },
  {
    version: "0.6.0",
    date: "2026-11-30",
    title: "Personalized recommendations",
    items: [
      "Gap & Guide now ranks your top missing essentials by season, foundation tier, category balance, lifestyle, and how well they pair with pieces you already own.",
      "Generate body- and closet-tailored fit, fabric, and color specs plus concrete outfit pairings with clickable items from your closet — cached automatically until your closet or profile changes.",
      "Jump straight from any recommendation card into Buy or Pass with the recommended spec pre-filled as your note.",
      "Added an expandable Tier 2 checklist on Gap & Guide so you can track seasonal and refined staples alongside Tier 1.",
    ],
    ko: {
      title: "체형·옷장 맞춤 추천",
      items: [
        "빈칸 가이드에서 계절, 기본기 단계, 카테고리 균형, 라이프스타일, 보유 옷과의 코디 호환성을 바탕으로 다음에 채울 기본템 우선순위를 추천해요.",
        "내 키·몸무게·체형 특징·피하고 싶은 항목에 맞춘 추천 핏·소재·색상 스펙과 가진 옷 코디 조합(눌러서 옷장으로 이동)을 생성하고, 옷장이나 프로필이 바뀌기 전까지 자동으로 캐시해요.",
        "추천 카드에서 바로 '이 기준으로 살까 말까'를 누르면 추천 스펙이 메모에 자동 입력된 상태로 살까 말까 화면으로 연결돼요.",
        "빈칸 가이드에 2단계 계절·확장 기본템 체크리스트도 펼쳐 볼 수 있게 추가했어요.",
      ],
    },
  },
  {
    version: "0.5.2",
    date: "2026-11-30",
    title: "Photo crop, price & purchase date",
    items: [
      "Crop photos right inside Staple with corner drag handles and quick Full / Upper / Lower / Shoes presets — works on Buy or Pass, Add (Crop & add 1 photo), draft review, and already-saved garments.",
      "Added optional Price (type an exact price or tap a quick range) and Purchase date (calendar picker) fields when reviewing or editing garments.",
      "Closet cards now show the category name alongside the staple slot so full-body photos stay easy to tell apart in the All view.",
    ],
    ko: {
      title: "사진 자르기, 가격·구매일 추가",
      items: [
        "앱 안에서 바로 사진을 자를 수 있어요. 모서리 드래그와 전체·상체·하체·신발 빠른 프리셋을 지원하며, 살까 말까·추가(1장 잘라서 추가)·검토 화면은 물론 이미 저장한 옷 사진도 잘라 덮어쓸 수 있어요.",
        "옷 검토·수정 화면에 선택 항목으로 가격(정확한 금액 입력 또는 구간 칩)과 구매일(캘린더)을 추가했어요.",
        "옷장 전체 보기에서도 헷갈리지 않도록 카드에 카테고리 이름을 함께 표시해요.",
      ],
    },
  },
  {
    version: "0.5.1",
    date: "2026-11-30",
    title: "Edit saved garments",
    items: [
      "Edit any saved garment from its detail page in Closet: update name, category, staple slot, primary & secondary colors, tone, material, weight, seasons, fit, role, and note.",
      "Added an optional secondary colors field to tag editing so multi-color pieces are easier to refine.",
    ],
    ko: {
      title: "저장된 옷 수정",
      items: [
        "옷장에서 저장된 옷을 열어 이름, 카테고리, 기본템 슬롯, 주·보조 색상, 톤, 소재, 두께, 계절, 핏, 역할, 메모를 언제든 수정할 수 있어요.",
        "태그 편집 화면에 보조 색상 입력란을 추가해 배색이나 멀티 컬러 옷도 쉽게 다듬을 수 있어요.",
      ],
    },
  },
  {
    version: "0.5.0",
    date: "2026-11-30",
    title: "Buy or Pass",
    items: [
      "Snap an item or upload a shop screenshot on Buy or Pass to get a Strong Buy, Conditional Buy, or Pass verdict against your saved closet and body profile.",
      "See close duplicates in your closet, 2–3 concrete outfit pairings with clickable pieces you already own, and fabric/fit advice in your chosen language.",
      "Recent checks are saved so you can revisit them, record whether you bought or skipped an item, add a bought item straight to your closet, or delete the record.",
    ],
    ko: {
      title: "살까 말까",
      items: [
        "살까 말까에서 옷을 찍거나 쇼핑몰 스크린샷을 올리면, 저장된 내 옷장과 체형 프로필을 바탕으로 사세요·조건부 추천·패스 판정을 바로 받을 수 있어요.",
        "가진 옷과의 중복 여부, 이미 가진 옷으로 만드는 2–3개 코디 조합(바로 옷장으로 이동 가능), 체형·소재 궁합 조언을 선택한 언어로 볼 수 있어요.",
        "최근 확인한 기록이 저장되어 다시 보거나 샀어요/안 샀어요를 남기고, 산 옷은 옷장에 바로 추가하거나 기록을 삭제할 수 있어요.",
      ],
    },
  },
  {
    version: "0.4.0",
    date: "2026-11-29",
    title: "Korean and English",
    items: [
      "Staple is now in Korean. Switch between 한국어 and English any time in Profile → Language, or on the sign-in screen.",
      "New garment names, types and materials are written in your language. Garments you already saved keep their names (you can edit them).",
      "Gap & Guide, tags and colors are shown in your language; the privacy policy and release notes are available in both.",
    ],
    ko: {
      title: "한국어와 영어",
      items: [
        "Staple을 한국어로 쓸 수 있어요. 프로필 → 언어나 로그인 화면에서 한국어와 English를 언제든 바꿀 수 있어요.",
        "새로 추가하는 옷의 이름, 종류, 소재는 선택한 언어로 태그돼요. 이미 저장한 옷의 이름은 그대로예요 (직접 고칠 수 있어요).",
        "빈칸 가이드, 태그, 색이 선택한 언어로 보이고, 개인정보 처리방침과 변경 사항도 두 언어로 볼 수 있어요.",
      ],
    },
  },
  {
    version: "0.3.0",
    date: "2026-11-29",
    title: "Add many, review later",
    items: [
      "Add several photos at once, or shoot one after another. Labeling runs in the background, so you can keep adding or leave the screen.",
      "Closet shows a Needs review row. Tap a labeled photo to check its tags, save it, re-label it with a note, or discard it.",
      "A notice pops up when labels are ready, with a shortcut to review them.",
      "Labeling is much faster (a few seconds instead of about 30).",
      "Privacy policy updated: photos are stored when uploaded, before you review them.",
    ],
    ko: {
      title: "많이 올리고, 나중에 검토",
      items: [
        "여러 장을 한 번에 고르거나 연달아 찍을 수 있어요. 태그는 백그라운드에서 달리니 계속 추가하거나 화면을 떠나도 돼요.",
        "옷장에 검토 대기 줄이 생겼어요. 태그가 달린 사진을 눌러 확인하고 저장하거나, 메모와 함께 다시 태그하거나, 버릴 수 있어요.",
        "태그가 준비되면 알림이 뜨고, 바로 검토할 수 있어요.",
        "태그가 훨씬 빨라졌어요 (약 30초 → 몇 초).",
        "개인정보 처리방침 업데이트: 사진은 검토 전, 올리는 즉시 저장돼요.",
      ],
    },
  },
  {
    version: "0.2.0",
    date: "2026-11-29",
    title: "Your closet, saved",
    items: [
      "Sign in with Google. Your closet and profile are private to your account.",
      "Profile: set your essentials matrix (Men's or Women's), height, weight, body traits, lifestyle and things to avoid.",
      "Add: labels now use your profile's matrix, and Save to closet stores the photo and tags.",
      "Closet: your saved garments in a photo grid with category filters. Tap one to see its tags or delete it.",
      "Gap & Guide now counts the staples you actually own.",
      "Privacy policy updated for saved data.",
    ],
    ko: {
      title: "내 옷장, 저장 완료",
      items: [
        "Google로 로그인해요. 옷장과 프로필은 내 계정에서만 보여요.",
        "프로필: 기본템 매트릭스(남성/여성), 키, 몸무게, 체형 특징, 라이프스타일, 피하고 싶은 것을 설정해요.",
        "추가: 태그가 프로필의 매트릭스를 따르고, 옷장에 저장하면 사진과 태그가 저장돼요.",
        "옷장: 저장한 옷을 사진 그리드와 카테고리 필터로 봐요. 눌러서 태그를 보거나 삭제할 수 있어요.",
        "빈칸 가이드가 실제로 가진 기본템을 세요.",
        "저장 데이터에 맞춰 개인정보 처리방침을 업데이트했어요.",
      ],
    },
  },
  {
    version: "0.1.0",
    date: "2026-11-29",
    title: "First preview",
    items: [
      "Install Staple on your home screen and move between Closet, Buy or Pass, Add, Gap & Guide and Profile.",
      "Add: snap a garment and AI suggests its category, colors, fabric, fit and staple slot. You can edit every tag. Saving to your closet arrives in 0.2.",
      "Gap & Guide: see the Tier 1 staples for the Men's or Women's matrix, with in-season gaps first.",
      "Privacy policy and these release notes are now in Profile.",
    ],
    ko: {
      title: "첫 미리보기",
      items: [
        "Staple을 홈 화면에 설치하고 옷장, 살까 말까, 추가, 빈칸 가이드, 프로필을 오갈 수 있어요.",
        "추가: 옷을 찍으면 AI가 카테고리, 색, 소재, 핏, 기본템 슬롯을 제안해요. 태그는 모두 고칠 수 있어요. 옷장 저장은 0.2에서 나와요.",
        "빈칸 가이드: 남성 또는 여성 매트릭스의 1단계 기본템을 보고, 이번 계절에 빠진 것부터 확인해요.",
        "개인정보 처리방침과 변경 사항을 프로필에서 볼 수 있어요.",
      ],
    },
  },
];

export const CURRENT_VERSION = RELEASES[0].version;
