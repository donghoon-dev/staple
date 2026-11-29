/**
 * Korean display text for every Essentials Matrix slot (ADR 0012). The English canonical text and
 * the immutable IDs stay in essentials-matrix.ts / docs/product/essentials-matrix.md; this file is
 * a translation overlay only. `essentials-matrix.test.ts` requires an entry for every slot.
 */
import type { EssentialSlot, EssentialSlotId } from "./essentials-matrix";
import type { Locale } from "@/i18n/locales";

export interface SlotText {
  item: string;
  fabric: string;
  tip: string;
}

export const ESSENTIALS_MATRIX_KO: Record<EssentialSlotId, SlotText> = {
  // ───────────── 남성 · 1단계 ─────────────
  "M-OUT-01": {
    item: "언스트럭처드 싱글 블레이저",
    fabric: "홉색 울 / 울 혼방 / 코튼 트윌",
    tip: "딱딱한 정장 느낌 없이 티셔츠, 니트, 셔츠를 바로 단정하게 만들어요",
  },
  "M-OUT-02": {
    item: "미니멀 블루종 / 해링턴 재킷",
    fabric: "고밀도 코튼 개버딘 / 무광 나일론 혼방",
    tip: "출퇴근과 주말에 두루 입는 깔끔한 허리 길이 아우터",
  },
  "M-OUT-03": {
    item: "발마칸 또는 싱글 체스터필드 코트",
    fabric: "울 80% 이상 멜톤 또는 울·캐시미어 혼방",
    tip: "겨울 실루엣의 80%를 결정해요. 무릎에 닿는 길이가 오래가요",
  },
  "M-OUT-04": {
    item: "무광 미니멀 다운 패딩",
    fabric: "무광 나일론/폴리 겉감 + 덕/구스 다운",
    tip: "오래 입으려면 광택 소재와 큰 가슴 로고는 피하세요",
  },
  "M-TOP-01": {
    item: "헤비웨이트 무지 크루넥 티셔츠",
    fabric: "16–20수 코마 코튼 (비치지 않는 두께)",
    tip: "단독으로도, 레이어드 베이스로도 쓰는 기본. 목 립이 촘촘한지 확인하세요",
  },
  "M-TOP-02": {
    item: "코튼 긴팔 티셔츠",
    fabric: "미드웨이트 코튼 저지",
    tip: "환절기 단독 착용, 니트·맨투맨 안의 깔끔한 이너",
  },
  "M-TOP-03": {
    item: "옥스퍼드 버튼다운 셔츠 (OCBD)",
    fabric: "탄탄한 옥스퍼드 코튼",
    tip: "자연스러운 구김과 함께 멋스럽게 낡아요. 데님, 치노, 슬랙스를 모두 이어 줘요",
  },
  "M-TOP-04": {
    item: "하이게이지 크루넥 스웨터",
    fabric: "메리노 울 / 캐시미어 혼방 (봄엔 코튼 니트)",
    tip: "맨투맨보다 정돈돼 보이면서도 편안해요",
  },
  "M-TOP-05": {
    item: "무지 크루넥 맨투맨",
    fabric: "쭉쭉이(루프백) 프렌치 테리 코튼 (기모 없는 쪽 추천)",
    tip: "믿고 입는 편한 주말 기본템",
  },
  "M-BOT-01": {
    item: "다크 인디고 청바지 (생지 / 원워시)",
    fabric: "논스트레치 또는 저신축 12–14oz 코튼 데님",
    tip: "워싱 없는 깔끔한 진청은 스마트 캐주얼 바지를 대신할 수 있어요",
  },
  "M-BOT-02": {
    item: "미디엄 워시 스트레이트 청바지",
    fabric: "코튼 100% 또는 엘라스테인 1–2% 데님",
    tip: "어두운 상의와 밝은 상의 모두와 자연스럽게 어울려요",
  },
  "M-BOT-03": {
    item: "클래식 치노 팬츠",
    fabric: "고밀도 코튼 트윌",
    tip: "네이비, 화이트, 그레이, 올리브 상의와 잘 맞아요",
  },
  "M-BOT-04": {
    item: "테일러드 울 혼방 슬랙스",
    fabric: "드레이프와 주름 유지가 좋은 울 혼방",
    tip: "캐주얼이든 단정한 자리든 비율을 바로 정리해 줘요",
  },
  "M-SHO-01": {
    item: "미니멀 로우탑 스니커즈",
    fabric: "매끈한 풀그레인 가죽 또는 헤비 캔버스",
    tip: "로고 없는 코트화 실루엣은 슬랙스부터 청바지까지 다 어울려요",
  },
  // ───────────── 남성 · 2단계 ─────────────
  "M-OUT-05": {
    item: "브이넥 또는 크루넥 카디건",
    fabric: "메리노 울 또는 코튼·울 혼방",
    tip: "실내 온도 조절용, 겨울엔 코트 안 중간 레이어",
  },
  "M-OUT-06": {
    item: "트렌치코트 또는 맥코트",
    fabric: "발수 코튼 개버딘",
    tip: "비, 바람, 출근길에 입는 긴 환절기 아우터",
  },
  "M-TOP-06": {
    item: "니트 폴로 또는 피케 폴로 셔츠",
    fabric: "강연 코튼 니트, 비스코스 혼방 또는 코튼 피케",
    tip: "무지 티가 너무 캐주얼할 때 입는 한 단계 위의 여름 대안",
  },
  "M-TOP-07": {
    item: "린넨 / 코튼린넨 긴팔 셔츠",
    fabric: "린넨 100% 또는 코튼·린넨 혼방",
    tip: "소매를 걷어 입는 통기성 좋은 여름 레이어. 햇볕과 에어컨 모두 대비돼요",
  },
  "M-TOP-08": {
    item: "하프집 니트 또는 모크넥 / 터틀넥",
    fabric: "부드러운 메리노 울 / 캐시미어 혼방",
    tip: "블레이저와 코트 안의 따뜻한 겨울 이너 (목이 짧다면 모크넥·하프집이 잘 어울려요)",
  },
  "M-BOT-05": {
    item: "무릎 위 치노 / 무광 나일론 반바지",
    fabric: "코튼 트윌 또는 무광 타슬란 나일론",
    tip: "무릎에 살짝 닿는 깔끔한 길이라 늘어져 보이지 않아요",
  },
  "M-BOT-06": {
    item: "크림 / 에크루 또는 라이트 그레이 팬츠",
    fabric: "헤비 코튼 데님 또는 울 슬랙스",
    tip: "어두운 색 위주의 옷장을 바로 환기해 줘요",
  },
  "M-SHO-02": {
    item: "가죽 더비 슈즈 또는 페니 로퍼",
    fabric: "카프스킨 가죽 또는 스웨이드",
    tip: "스마트 캐주얼, 출근, 격식 있는 자리의 코디를 잡아 줘요",
  },
  // ───────────── 여성 · 1단계 ─────────────
  "W-OUT-01": {
    item: "테일러드 싱글 블레이저",
    fabric: "울 혼방 / 탄탄한 트윌",
    tip: "티셔츠 + 청바지를 바로 완성해 줘요. 자연스럽고 살짝 여유 있는 어깨를 고르세요",
  },
  "W-OUT-02": {
    item: "클래식 트렌치 또는 미드 길이 맥코트",
    fabric: "빳빳한 코튼 개버딘",
    tip: "대표적인 환절기 아우터. 체구가 작다면 무릎·허벅지 중간 길이가 잘 어울려요",
  },
  "W-OUT-03": {
    item: "핸드메이드 / 싱글 울 코트",
    fabric: "울 80–90% 이상 또는 울·캐시미어",
    tip: "겨울의 중심. 깔끔한 일자 실루엣에 허리 벨트는 선택",
  },
  "W-OUT-04": {
    item: "무광 숏/미드 다운 패딩",
    fabric: "무광 겉감 + 구스/덕 다운",
    tip: "추운 날의 일꾼. 광택 없이 깔끔한 퀼팅을 고르세요",
  },
  "W-OUT-05": {
    item: "하이게이지 크루넥 또는 브이넥 카디건",
    fabric: "고운 메리노 울 / 코마 코튼 니트",
    tip: "단추를 잠가 니트 상의로, 걸치거나 레이어드해 사계절 입어요",
  },
  "W-TOP-01": {
    item: "비치지 않는 크루넥 / 보트넥 반팔 티셔츠",
    fabric: "코마 코튼 또는 코튼·모달 혼방",
    tip: "수많은 코디의 바탕. 비치지 않는 밀도와 깔끔한 어깨선을 먼저 보세요",
  },
  "W-TOP-02": {
    item: "슬림~레귤러 코튼 긴팔 티셔츠",
    fabric: "부드러운 코튼 저지 또는 텐셀·코튼",
    tip: "환절기 단독 착용과 레이어드의 필수 베이스",
  },
  "W-TOP-03": {
    item: "빳빳한 포플린 또는 옥스퍼드 셔츠",
    fabric: "고밀도 코튼 포플린 또는 옥스퍼드",
    tip: "넣어 입고, 반만 넣고, 나시·티 위에 열어 입거나 스웨터 안에 레이어드해요",
  },
  "W-TOP-04": {
    item: "하이게이지 크루넥 또는 브이넥 스웨터",
    fabric: "메리노 울 / 캐시미어 혼방",
    tip: "촘촘하고 매끈한 니트 결이 단순한 바지와 스커트를 고급스럽게 해 줘요",
  },
  "W-TOP-05": {
    item: "미니멀 드레이프 블라우스",
    fabric: "실크, 트리아세테이트 또는 무광 크레이프 폴리",
    tip: "빳빳한 셔츠보다 부드럽고 차려입은 느낌. 출근과 저녁 약속에 좋아요",
  },
  "W-BOT-01": {
    item: "스트레이트 또는 세미와이드 미디엄 워시 청바지",
    fabric: "논스트레치 또는 저신축 코튼 데님",
    tip: "디스트로이드 없는 깔끔한 워싱이 계절 내내 단정해요",
  },
  "W-BOT-02": {
    item: "다크 인디고 또는 워시드 블랙 청바지",
    fabric: "코튼 데님",
    tip: "더 매끈하고 차분한 톤으로 캐주얼 룩을 잡아 줘요",
  },
  "W-BOT-03": {
    item: "하이웨이스트 테일러드 와이드/스트레이트 슬랙스",
    fabric: "흐르는 울 혼방 / 폴리·레이온 수팅",
    tip: "다리 라인을 길어 보이게 하고, 스니커즈와 로퍼 모두 받쳐 줘요",
  },
  "W-BOT-04": {
    item: "크림 / 베이지 코튼 치노 또는 에크루 팬츠",
    fabric: "고밀도 코튼 트윌",
    tip: "어두운 아우터와 두꺼운 겨울 니트를 자연스럽게 밝혀 줘요",
  },
  "W-DRS-01": {
    item: "미디 A라인 또는 스트레이트 스커트",
    fabric: "울 혼방, 코튼 트윌 또는 은은한 광택의 새틴",
    tip: "무릎 아래 미디 길이는 니트, 티셔츠, 블레이저와 매끄럽게 어울려요",
  },
  "W-SHO-01": {
    item: "미니멀 화이트 스니커즈 & 클래식 로퍼/플랫",
    fabric: "매끈한 가죽",
    tip: "편한 캐주얼과 단정한 자리를 모두 커버하는 데일리 한 쌍 (흰 스니커즈 + 검정 로퍼나 발레 플랫)",
  },
  // ───────────── 여성 · 2단계 ─────────────
  "W-OUT-06": {
    item: "노칼라 트위드 / 부클레 숏 재킷",
    fabric: "울 부클레 / 탄탄한 트위드",
    tip: "격식 있는 자리와 캐주얼 데님 믹스매치를 이어 줘요",
  },
  "W-OUT-07": {
    item: "미니멀 가죽 블루종 또는 스웨이드 재킷",
    fabric: "램스킨, 좋은 비건 레더 또는 스웨이드",
    tip: "단순한 코튼·니트 기본템 위에 오래가는 질감 대비를 더해요",
  },
  "W-TOP-06": {
    item: "얇은 터틀넥 또는 모크넥 레이어드 니트",
    fabric: "고운 메리노 울 또는 울·텐셀 혼방",
    tip: "셔츠, 블레이저, 원피스, 코트 안의 따뜻하고 매끈한 베이스",
  },
  "W-TOP-07": {
    item: "린넨 셔츠 또는 반팔 여름 니트",
    fabric: "린넨 100% 또는 통기성 좋은 강연 코튼 니트",
    tip: "기본 저지 티를 대신하는 단정한 여름 대안",
  },
  "W-TOP-08": {
    item: "무지 크루넥 맨투맨",
    fabric: "탄탄한 프렌치 테리 코튼",
    tip: "쉬는 날의 편안함. 미디 스커트나 슬랙스 위에도 깔끔하게 어울려요",
  },
  "W-DRS-02": {
    item: "미니멀 미디 원피스 (셔츠 원피스 또는 깔끔한 시프트)",
    fabric: "빳빳한 코튼, 울 크레이프 또는 트리아세테이트",
    tip: "바쁜 아침과 차려입는 자리에 고민 없는 원피스 한 벌",
  },
  "W-BOT-05": {
    item: "테일러드 버뮤다 / 허벅지 중간 길이 반바지",
    fabric: "코튼 트윌 또는 린넨 혼방",
    tip: "테일러드 허리와 적당한 길이로 여름 코디를 단정하게 유지해요",
  },
  "W-SHO-02": {
    item: "로우힐 가죽 앵클부츠 (3–5cm)",
    fabric: "매끈한 카프스킨 또는 램스킨",
    tip: "롱코트, 스트레이트 청바지, 미디 스커트 아래 클래식한 겨울 신발",
  },
  "W-SHO-03": {
    item: "미니멀 가죽 스트랩 샌들 또는 슬링백",
    fabric: "가죽",
    tip: "캐주얼과 출근 모두에 신는 시원한 여름 기본템",
  },
};

/** Slot text in the requested language (English comes from the canonical matrix). */
export function slotText(slot: EssentialSlot, locale: Locale): SlotText {
  return locale === "ko" ? ESSENTIALS_MATRIX_KO[slot.id] : { item: slot.item, fabric: slot.fabric, tip: slot.tip };
}

/** Display names for the lowercase English colors the matrix and AI labels use (stored values stay English). */
const COLOR_KO: Record<string, string> = {
  white: "화이트",
  black: "블랙",
  navy: "네이비",
  "dark navy": "다크 네이비",
  charcoal: "차콜",
  grey: "그레이",
  gray: "그레이",
  "heather grey": "헤더 그레이",
  "light grey": "라이트 그레이",
  "dark grey": "다크 그레이",
  beige: "베이지",
  khaki: "카키",
  "khaki-beige": "카키 베이지",
  cream: "크림",
  ecru: "에크루",
  ivory: "아이보리",
  "off-white": "오프화이트",
  camel: "카멜",
  tan: "탄",
  taupe: "토프",
  brown: "브라운",
  "dark brown": "다크 브라운",
  "espresso brown": "에스프레소 브라운",
  olive: "올리브",
  green: "그린",
  "light blue": "라이트 블루",
  blue: "블루",
  "medium blue": "미디엄 블루",
  "dark indigo": "다크 인디고",
  indigo: "인디고",
  "washed black": "워시드 블랙",
  red: "레드",
  burgundy: "버건디",
  pink: "핑크",
  orange: "오렌지",
  yellow: "옐로",
  purple: "퍼플",
  "breton stripe": "브르타뉴 스트라이프",
  "ivory satin": "아이보리 새틴",
  "champagne satin": "샴페인 새틴",
};

export function colorName(color: string, locale: Locale): string {
  if (locale !== "ko") return color;
  return COLOR_KO[color.trim().toLowerCase()] ?? color;
}
