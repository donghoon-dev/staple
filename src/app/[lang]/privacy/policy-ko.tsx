import { REPO_ISSUES_URL, Section } from "./policy-en";

/** 한국어 개인정보 처리방침. policy-en.tsx와 같은 내용입니다 (ADR 0012). */
export function PolicyKo() {
  return (
    <article className="space-y-6 rounded-2xl border border-border bg-surface p-5">
      <Section title="1. 수집하는 정보">
        <ul className="list-disc space-y-1.5 pl-4">
          <li>
            <b className="font-medium text-foreground">Google 계정</b>: 계정 ID와 이메일 주소. 로그인과 사용자별 데이터
            분리에만 써요. 이름, 프로필 사진, 연락처는 저장하지 않아요.
          </li>
          <li>
            <b className="font-medium text-foreground">체형 & 스타일 프로필</b>: 입력한 경우 남성/여성 매트릭스, 키,
            몸무게, 체형 특징, 라이프스타일, 피하고 싶은 것.
          </li>
          <li>
            <b className="font-medium text-foreground">옷장</b>: 올린 옷 사진, 태그(카테고리, 색, 소재, 핏, 기본템
            슬롯), 메모.
          </li>
          <li>
            <b className="font-medium text-foreground">구매 판단</b>: 고민 중인 옷의 사진이나 스크린샷과 그 판단 결과.
          </li>
        </ul>
        <p>
          사진은 백그라운드에서 태그할 수 있도록 추가 화면에서 올리는 즉시 축소본(긴 변 1280px)으로 저장돼요. 원본은 내
          휴대폰에 남아요. 검토 중에 버린 사진은 태그와 함께 삭제돼요.
        </p>
      </Section>

      <Section title="2. 이용 목적">
        <p>
          Staple 기능을 위해서만 써요: 옷 태그, 옷장의 빈칸 찾기, 룩 조합, 내 체형에 맞는 구매 판단 조언. 광고, 제3자를 위한
          프로파일링, 데이터 판매는 하지 않아요.
        </p>
      </Section>

      <Section title="3. AI 처리 (Google Gemini)">
        <p>
          옷을 태그하거나 구매를 판단할 때, 사진·메모와 함께 프로필과 옷장의 간단한 요약(태그만, 다른 옷 사진·이메일·계정
          ID 제외)이 Google Gemini API로 전송돼요.
        </p>
        <p>
          미리보기 기간에는 Gemini 무료 등급을 쓸 수 있고, 이 경우 Google이 제출된 내용을 제품 개선에 사용할 수 있어요.
          얼굴이나 다른 개인 정보가 보이는 사진은 올리지 마세요.
        </p>
      </Section>

      <Section title="4. 저장 위치">
        <p>
          계정, 프로필, 옷장 기록은 Supabase(서울 리전)에 저장돼요. 행 수준 보안(RLS)으로 모든 기록은 본인만 볼 수
          있고, 사진은 비공개 저장소에 보관돼요. 앱은 Vercel에서 호스팅돼요. Google 로그인에는 Google 개인정보처리방침도
          적용돼요.
        </p>
      </Section>

      <Section title="5. 보관과 삭제">
        <p>
          데이터는 직접 삭제할 때까지 보관돼요. 옷과 사진은 앱에서 언제든 지울 수 있고(옷장 → 옷 선택 → 삭제),{" "}
          <b className="font-medium text-foreground">프로필 → 계정 및 데이터 삭제</b>에서 계정과 모든 저장 데이터(체형
          프로필, 나만의 기본템 설정, 등록한 옷과 사진, 구매 판단 기록)를 즉시 영구 삭제할 수 있어요.
        </p>
        <p>
          문의가 있거나 삭제에 도움이 필요하면{" "}
          <a
            href={REPO_ISSUES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline underline-offset-4"
          >
            GitHub
          </a>
          에 이슈를 남기거나 Google 로그인 화면에 표시된 지원 이메일로 연락해 주세요.
        </p>
      </Section>

      <Section title="6. 변경">
        <p>방침이 바뀌면 위의 시행일을 갱신하고, 새로운 기능(변경 사항)에 알려 드려요.</p>
      </Section>
    </article>
  );
}
