/* ==========================================================================
   주식회사 국토포레스 철거 (KUKTO FORES DEMOLITION) - Interactive App Logic
   - data/site-data.js 기반 동적 콘텐츠 관리 + 관리자 미리보기 연동
   - 실전 웹 견적 폼 전송 (Formspree / Web3Forms / Webhook + 로컬 백업)
   ========================================================================== */

(() => {
  "use strict";

  const DRAFT_KEY = "kukto_site_draft_v1";
  const QUOTES_KEY = "kukto_fores_quotes";
  const CUSTOMER_REVIEWS_KEY = "kukto_customer_reviews_v1";

  /* --------------------------------------------------------------------------
     0. 통합 설정 데이터 로드 (site-data.js + 관리자 미리보기 임시본 병합)
     -------------------------------------------------------------------------- */
  function loadSiteData() {
    const base = window.KUKTO_SITE_DATA ? JSON.parse(JSON.stringify(window.KUKTO_SITE_DATA)) : {};
    let isPreviewDraft = false;
    try {
      const rawDraft = localStorage.getItem(DRAFT_KEY);
      if (rawDraft) {
        const parsed = JSON.parse(rawDraft);
        if (parsed && typeof parsed === "object" && parsed.company) {
          isPreviewDraft = true;
          return { data: parsed, isPreviewDraft };
        }
      }
    } catch {
      // ignore storage errors
    }
    return { data: base, isPreviewDraft };
  }

  const { data: SITE_DATA, isPreviewDraft } = loadSiteData();
  const COMPANY = SITE_DATA.company || {};
  const INTEGRATIONS = SITE_DATA.integrations || {};
  const DOCS = SITE_DATA.docs || {};
  const PRICING = SITE_DATA.pricing || {};
  const PORTFOLIO_ITEMS = Array.isArray(SITE_DATA.portfolio) ? SITE_DATA.portfolio : [];
  const REVIEWS_DATA = SITE_DATA.reviews || { ratingScore: "4.9", ratingCaption: "실제 시공 완료 고객 검증 후기", items: [] };
  const FAQS_DATA = SITE_DATA.faqs || { main: [], subsidy: [] };

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* --------------------------------------------------------------------------
     1. 관리자 임시 미리보기 배너 & 동적 콘텐츠 반영 (Hydration)
     -------------------------------------------------------------------------- */
  function showPreviewDraftBar() {
    if (!isPreviewDraft) return;
    const bar = document.createElement("div");
    bar.className = "preview-draft-bar";
    bar.innerHTML = `
      <div class="container preview-draft-bar__inner">
        <span><strong>[관리자 미리보기 모드]</strong> 방금 수정하신 임시 내용이 화면에 적용 중입니다. 웹에 영구 반영하려면 관리자 센터에서 <code>site-data.js</code>를 저장하세요.</span>
        <div class="preview-draft-bar__actions">
          <a href="./admin.html" class="preview-draft-bar__btn preview-draft-bar__btn--primary">관리자 센터로 돌아가기</a>
          <button type="button" class="preview-draft-bar__btn" id="clearPreviewDraftBtn">미리보기 종료</button>
        </div>
      </div>
    `;
    document.body.prepend(bar);
    const clearBtn = document.getElementById("clearPreviewDraftBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {
          // ignore
        }
        window.location.reload();
      });
    }
  }

  function applySiteData() {
    showPreviewDraftBar();

    const phone = COMPANY.phone || "031-205-5444";
    const telHref = `tel:${phone.replace(/[^0-9+]/g, "")}`;

    // 전화 링크 및 텍스트 일괄 동기화
    document.querySelectorAll('a[href^="tel:"]').forEach((a) => {
      a.setAttribute("href", telHref);
      const span = a.querySelector("span");
      if (span && /\d{2,4}-\d{3,4}-\d{4}/.test(span.textContent)) {
        span.textContent = phone;
      } else if (/\d{2,4}-\d{3,4}-\d{4}/.test(a.textContent)) {
        a.textContent = a.textContent.replace(/\d{2,4}-\d{3,4}-\d{4}/g, phone);
      }
    });

    // data-site 텍스트 바인딩
    const bindings = {
      brandName: COMPANY.brandName,
      brandSub: COMPANY.brandSub,
      legalName: COMPANY.legalName,
      footerBrandSub: COMPANY.footerBrandSub,
      tagline: COMPANY.tagline,
      hours: COMPANY.hours,
      copyright: COMPANY.copyright,
      csMeta: `팩스 ${COMPANY.fax || "031-283-3444"} · 이메일 ${COMPANY.email || "kuk4949@naver.com"}`,
      bizLine1: `법인명(상호): ${COMPANY.legalName || "주식회사 국토포레스"}`,
      ceoLine: `대표자: ${COMPANY.ceo || "이태호"}`,
      bizNoLine: `사업자등록번호: ${COMPANY.bizNo || "295-87-02664"}`,
      corpNoLine: `법인등록번호: ${COMPANY.corpNo || "135811-0460732"}`,
      addressLine: `사업장(본점) 소재지: ${COMPANY.address || ""}`,
      typesLine: `주요 업종: ${COMPANY.businessTypes || ""}`,
      homeBannerBadge: SITE_DATA.banners?.homeBadge,
      homeBannerText: SITE_DATA.banners?.homeText,
      homeBannerLink: SITE_DATA.banners?.homeLinkText,
      subsidyBannerBadge: SITE_DATA.banners?.subsidyBadge,
      subsidyBannerText: SITE_DATA.banners?.subsidyText,
      subsidyBannerLink: SITE_DATA.banners?.subsidyLinkText,
      heroEyebrow: SITE_DATA.hero?.eyebrow,
      heroTitleLine1: SITE_DATA.hero?.titleLine1,
      heroTitleAccent: SITE_DATA.hero?.titleAccent,
      heroTitleLine3: SITE_DATA.hero?.titleLine3,
      heroDesc: SITE_DATA.hero?.desc,
      heroCardTag: SITE_DATA.hero?.cardTag,
      heroCardTitle: SITE_DATA.hero?.cardTitle,
      heroCardSub: SITE_DATA.hero?.cardSub,
      ratingScore: REVIEWS_DATA.ratingScore,
      ratingCaption: REVIEWS_DATA.ratingCaption,
      manualTitle: DOCS.subsidyManualTitle
    };

    document.querySelectorAll("[data-site]").forEach((el) => {
      const key = el.getAttribute("data-site");
      const val = bindings[key];
      if (val !== undefined && val !== null && val !== "") {
        el.textContent = val;
      }
    });

    // PDF 매뉴얼 다운로드 링크 바인딩
    if (DOCS.subsidyManualPath) {
      document.querySelectorAll("[data-manual-download]").forEach((link) => {
        link.setAttribute("href", DOCS.subsidyManualPath);
        if (DOCS.subsidyManualFileName) {
          link.setAttribute("download", DOCS.subsidyManualFileName);
        }
      });
    }

    // 카카오톡 오픈채팅 링크가 설정되어 있으면 플로팅/CTA 버튼 노출
    const kakaoUrl = (COMPANY.kakaoUrl || "").trim();
    document.querySelectorAll("[data-kakao-link]").forEach((el) => {
      if (kakaoUrl) {
        el.setAttribute("href", kakaoUrl);
        el.hidden = false;
      } else {
        el.hidden = true;
      }
    });

    // 네이버 블로그 링크가 설정되어 있으면 플로팅/푸터 버튼 노출
    const blogUrl = (COMPANY.blogUrl || "").trim();
    document.querySelectorAll("[data-blog-link]").forEach((el) => {
      if (blogUrl) {
        el.setAttribute("href", blogUrl);
        el.hidden = false;
      } else {
        el.hidden = true;
      }
    });

    // 실적 지표 스트립 동기화
    if (Array.isArray(SITE_DATA.metrics) && SITE_DATA.metrics.length) {
      const metricItems = document.querySelectorAll(".metrics-bar .metric-item");
      metricItems.forEach((item, idx) => {
        const m = SITE_DATA.metrics[idx];
        if (!m) return;
        const counter = item.querySelector(".counter");
        const unit = item.querySelector(".metric-item__unit");
        const label = item.querySelector(".metric-item__label");
        if (counter) {
          counter.dataset.target = String(m.value);
          counter.dataset.decimals = String(m.decimals || 0);
        }
        if (unit) unit.textContent = m.unit || "";
        if (label) label.textContent = m.label || "";
      });
    }

    // 견적 계산기 단가 동기화
    if (PRICING.rates) {
      document.querySelectorAll("#calcSpaceGroup .calc-choice").forEach((btn) => {
        const key = btn.dataset.space;
        if (key && PRICING.rates[key] !== undefined) {
          btn.dataset.rate = String(PRICING.rates[key]);
        }
      });
    }
    if (PRICING.scopes) {
      document.querySelectorAll("#calcScopeGroup .calc-choice").forEach((btn) => {
        const key = btn.dataset.scope;
        if (key && PRICING.scopes[key] !== undefined) {
          btn.dataset.mult = String(PRICING.scopes[key]);
        }
      });
    }

    // 고객 후기 렌더링은 하단 고객 만족도 모듈(8.5)에서 통합 실행됩니다.

    // FAQ 동적 렌더링 (메인 & 폐업지원금)
    const mainFaqList = document.getElementById("faqList");
    if (mainFaqList && Array.isArray(FAQS_DATA.main) && FAQS_DATA.main.length) {
      renderFaqList(mainFaqList, FAQS_DATA.main);
    }
    const subsidyFaqList = document.getElementById("subsidyFaqList");
    if (subsidyFaqList && Array.isArray(FAQS_DATA.subsidy) && FAQS_DATA.subsidy.length) {
      renderFaqList(subsidyFaqList, FAQS_DATA.subsidy);
    }
  }

  function renderFaqList(container, items) {
    container.innerHTML = items
      .map(
        (item, idx) => `
      <div class="faq-item${idx === 0 ? " is-open" : ""}">
        <button type="button" class="faq-q" aria-expanded="${idx === 0 ? "true" : "false"}">
          <span>${escapeHtml(item.q)}</span>
          <span class="faq-icon" aria-hidden="true"></span>
        </button>
        <div class="faq-a">
          <p>${escapeHtml(item.a)}</p>
        </div>
      </div>
    `
      )
      .join("");
  }

  applySiteData();

  /* --------------------------------------------------------------------------
     2. 약관 / 법적 안내 / 사업자 검증 콘텐츠
     -------------------------------------------------------------------------- */
  const LEGAL_CONTENT = {
    guarantee: {
      title: `${COMPANY.legalName || "주식회사 국토포레스"} 본사보장약관 (핵심 요약)`,
      html: `
        <h4>제1조 (본사 직접 계약 및 책임 시공)</h4>
        <p>모든 철거·원상복구 도급계약은 ${escapeHtml(COMPANY.legalName || "주식회사 국토포레스")}(대표자 ${escapeHtml(COMPANY.ceo || "이태호")}, 사업자등록번호 ${escapeHtml(COMPANY.bizNo || "295-87-02664")}, 법인등록번호 ${escapeHtml(COMPANY.corpNo || "135811-0460732")}) 본사가 직접 계약 당사자가 되며, 시공 중 발생하는 품질·일정·민원 사안에 대해 본사가 직접 책임을 집니다.</p>
        <h4>제2조 (실측 확정가 100% 보장)</h4>
        <p>담당 직영 팀장의 무료 방문 실측 후 발행된 서면 확정 견적서를 기준으로 시공합니다. 고객의 서면 추가 작업 요청이 없는 상태에서 임의로 추가 비용이 청구될 경우, 본사가 차액의 100%를 보상합니다.</p>
        <h4>제3조 (안전 보험 및 적법 폐기물 처리)</h4>
        <p>시공 중 건물 공용부나 인접 시설에 예기치 못한 피해가 발생할 경우 가입된 영업배상책임보험(최대 5억 원 한도)을 통해 신속하게 원상복구 및 배상 처리합니다. 모든 폐기물은 인허가 처리장을 통해 적법 반출합니다.</p>
        <h4>제4조 (임대차 원상복구 검수 지원)</h4>
        <p>원상복구 약정 범위 내 미비 사항이 임대인 검수 과정에서 확인될 경우, 준공 후 7일 이내 무상 보완 시공을 진행합니다.</p>
      `
    },
    privacy: {
      title: "개인정보 수집 및 이용 안내",
      html: `
        <h4>1. 수집하는 개인정보 항목</h4>
        <p>성함(상호), 연락처(휴대전화번호), 현장 지역, 공간 유형 및 면적, 상담 요청 사항</p>
        <h4>2. 수집 및 이용 목적</h4>
        <p>무료 방문 실측 일정 안내, 철거·원상복구 확정 견적 산출, 소상공인 폐업지원금(희망리턴패키지) 1:1 안내 및 고객 문의 응대</p>
        <h4>3. 보유 및 이용 기간</h4>
        <p>상담 완료 후 1년간 보관하며, 고객의 삭제 요청 시 지체 없이 파기합니다. (단, 관계 법령에 따른 계약·정산 서류는 법정 보존 기간 준수)</p>
        <h4>4. 개인정보 보호 책임자</h4>
        <p>${escapeHtml(COMPANY.legalName || "주식회사 국토포레스")} 고객지원팀 · 대표자 ${escapeHtml(COMPANY.ceo || "이태호")} · 대표전화 ${escapeHtml(COMPANY.phone || "031-205-5444")} · 이메일 ${escapeHtml(COMPANY.email || "kuk4949@naver.com")}</p>
      `
    },
    business: {
      title: "법인 사업자등록 검증 정보",
      html: `
        <div class="biz-cert-box">
          <div class="biz-cert-badge">국세청 등록 정식 법인사업자 · 희망리턴패키지 적격 시공업체</div>
          <table class="biz-cert-table">
            <tbody>
              <tr><th>법인명 (상호)</th><td><strong>${escapeHtml(COMPANY.legalName || "주식회사 국토포레스")}</strong></td></tr>
              <tr><th>대표자</th><td>${escapeHtml(COMPANY.ceo || "이태호")}</td></tr>
              <tr><th>사업자등록번호</th><td><strong>${escapeHtml(COMPANY.bizNo || "295-87-02664")}</strong></td></tr>
              <tr><th>법인등록번호</th><td>${escapeHtml(COMPANY.corpNo || "135811-0460732")}</td></tr>
              <tr><th>개업연월일</th><td>${escapeHtml(COMPANY.openDate || "2023년 01월 25일")} (${escapeHtml(COMPANY.taxOffice || "동수원세무서")})</td></tr>
              <tr><th>본점 소재지</th><td>${escapeHtml(COMPANY.address || "경기도 수원시 영통구 중부대로462번길 41-4, 3층(원천동)")}</td></tr>
              <tr><th>사업의 종류</th><td>${escapeHtml(COMPANY.businessTypes || "")}</td></tr>
              <tr><th>대표 연락처</th><td>${escapeHtml(COMPANY.phone || "031-205-5444")} / ${escapeHtml(COMPANY.email || "kuk4949@naver.com")}</td></tr>
            </tbody>
          </table>
          <p class="biz-cert-note">※ 소상공인 폐업지원금(점포철거비) 정산 시 사업자등록증 사본, 표준 도급계약서, 세부 공사내역서, 전자세금계산서를 정식 발행해 드립니다.</p>
        </div>
      `
    }
  };

  /* --------------------------------------------------------------------------
     3. 공통 DOM 유틸 & 헤더/모바일 메뉴/스크롤 애니메이션
     -------------------------------------------------------------------------- */
  const header = document.getElementById("header");
  const menuToggle = document.getElementById("menuToggle");
  const mobileNav = document.getElementById("mobileNav");
  const scrollTopBtn = document.getElementById("scrollTopBtn");

  const navLinks = Array.from(document.querySelectorAll(".nav__link"));
  const hashNavLinks = navLinks.filter((link) => (link.getAttribute("href") || "").startsWith("#"));
  const sections = hashNavLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  function onScroll() {
    if (header) {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    }
    if (!sections.length) return;
    const scrollPos = window.scrollY + 130;
    sections.forEach((sec) => {
      const top = sec.offsetTop;
      const bottom = top + sec.offsetHeight;
      const id = sec.getAttribute("id");
      const link = document.querySelector(`.nav__link[href="#${id}"]`);
      if (link) {
        link.classList.toggle("is-active", scrollPos >= top && scrollPos < bottom);
      }
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (scrollTopBtn) {
    scrollTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = !mobileNav.hidden;
      mobileNav.hidden = isOpen;
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
    });

    mobileNav.querySelectorAll("a, button").forEach((el) => {
      el.addEventListener("click", () => {
        mobileNav.hidden = true;
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const revealObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => revealObs.observe(el));

    const counterEls = document.querySelectorAll(".counter");
    const counterObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = parseFloat(el.dataset.target || "0");
          const decimals = parseInt(el.dataset.decimals || "0", 10);
          const duration = 1100;
          const start = performance.now();

          function tick(now) {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = target * eased;
            el.textContent = decimals > 0
              ? current.toFixed(decimals)
              : Math.round(current).toLocaleString("ko-KR");
            if (progress < 1) {
              requestAnimationFrame(tick);
            }
          }
          requestAnimationFrame(tick);
          obs.unobserve(el);
        });
      },
      { threshold: 0.35 }
    );
    counterEls.forEach((el) => counterObs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* --------------------------------------------------------------------------
     4. 전문 서비스 탭 전환
     -------------------------------------------------------------------------- */
  const serviceTabs = document.querySelectorAll("[data-service-tab]");
  const servicePanels = document.querySelectorAll("[data-service-panel]");

  serviceTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.serviceTab;
      serviceTabs.forEach((btn) => {
        const active = btn === tab;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
      servicePanels.forEach((panel) => {
        const match = panel.dataset.servicePanel === target;
        panel.hidden = !match;
        panel.classList.toggle("is-active", match);
      });
    });
  });

  /* --------------------------------------------------------------------------
     5. 30초 예상 철거 견적 계산기 (URL 쿼리 버그 수정 완료)
     -------------------------------------------------------------------------- */
  const subsidyPerPyeong = Number(PRICING.subsidyPerPyeong || 20);
  const subsidyMaxNew = Number(PRICING.subsidyMaxNew || 600);
  const subsidyMaxOld = Number(PRICING.subsidyMaxOld || 400);

  const calcState = {
    spaceKey: "retail",
    spaceLabel: "상가·카페",
    baseRate: Number(PRICING.rates?.retail || 13),
    scopeKey: "full",
    scopeLabel: "전체 철거",
    scopeMult: Number(PRICING.scopes?.full || 1.0),
    area: 25,
    noElevator: false,
    nightWork: false,
    asbestos: false,
    subsidy: true
  };

  const spaceBtns = document.querySelectorAll("#calcSpaceGroup .calc-choice");
  const scopeBtns = document.querySelectorAll("#calcScopeGroup .calc-choice");
  const areaSlider = document.getElementById("calcAreaSlider");
  const areaValueEl = document.getElementById("calcAreaValue");
  const sqmValueEl = document.getElementById("calcSqmValue");
  const optNoElevator = document.getElementById("optNoElevator");
  const optNightWork = document.getElementById("optNightWork");
  const optAsbestos = document.getElementById("optAsbestos");
  const optSubsidy = document.getElementById("optSubsidy");

  const summaryTextEl = document.getElementById("calcSummaryText");
  const priceRangeEl = document.getElementById("calcPriceRange");
  const subsidyBoxEl = document.getElementById("calcSubsidyBox");
  const subsidyAmountEl = document.getElementById("calcSubsidyAmount");
  const netRangeEl = document.getElementById("calcNetRange");
  const durationEl = document.getElementById("calcDuration");

  function roundToTen(num) {
    return Math.max(50, Math.round(num / 10) * 10);
  }

  function updateCalculator() {
    if (!areaSlider) return;
    const area = calcState.area;
    const sqm = (area * 3.3058).toFixed(1);

    if (areaValueEl) areaValueEl.textContent = String(area);
    if (sqmValueEl) sqmValueEl.textContent = `(약 ${sqm}㎡)`;

    let scaleFactor = 1.0;
    if (area >= 60) scaleFactor = 0.88;
    else if (area >= 35) scaleFactor = 0.93;
    else if (area <= 10) scaleFactor = 1.15;

    let baseCost = area * calcState.baseRate * calcState.scopeMult * scaleFactor;
    baseCost = Math.max(baseCost, 85);

    if (calcState.noElevator) baseCost *= 1.12;
    if (calcState.nightWork) baseCost *= 1.15;
    if (calcState.asbestos) baseCost += 65 + area * 1.8;

    const minCost = roundToTen(baseCost * 0.9);
    const maxCost = roundToTen(baseCost * 1.12);

    if (summaryTextEl) {
      summaryTextEl.textContent = `${calcState.spaceLabel} · ${calcState.scopeLabel} · ${area}평 기준`;
    }
    if (priceRangeEl) {
      priceRangeEl.textContent = `${minCost.toLocaleString("ko-KR")}만원 ~ ${maxCost.toLocaleString("ko-KR")}만원`;
    }

    let daysText = "약 1~2일";
    if (calcState.scopeKey === "restore") {
      if (area <= 20) daysText = "약 2~3일";
      else if (area <= 50) daysText = "약 3~5일";
      else daysText = "약 5~8일";
    } else {
      if (area <= 15) daysText = "약 1일";
      else if (area <= 40) daysText = "약 1~2일";
      else if (area <= 80) daysText = "약 2~4일";
      else daysText = "약 4~6일";
    }
    if (durationEl) durationEl.textContent = daysText;

    const isCommercial = calcState.spaceKey !== "residential";
    if (subsidyBoxEl) {
      subsidyBoxEl.hidden = !(calcState.subsidy && isCommercial);
    }
    if (calcState.subsidy && isCommercial) {
      const maxSubsidy = Math.min(subsidyMaxNew, Math.round(area * subsidyPerPyeong));
      const netMin = Math.max(0, minCost - maxSubsidy);
      const netMax = Math.max(0, maxCost - maxSubsidy);
      if (subsidyAmountEl) {
        subsidyAmountEl.textContent = `- 최대 ${maxSubsidy.toLocaleString("ko-KR")}만원`;
      }
      if (netRangeEl) {
        netRangeEl.textContent =
          netMax === 0
            ? "0원 (부가세 별도)"
            : `${netMin.toLocaleString("ko-KR")}만원 ~ ${netMax.toLocaleString("ko-KR")}만원`;
      }
    }
    const calcToSubLink = document.getElementById("calcToSubsidyLink");
    if (calcToSubLink) {
      calcToSubLink.href = `./subsidy.html?area=${area}&cost=${Math.round((minCost + maxCost) / 2)}#subsidy-calc`;
    }
  }

  spaceBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      spaceBtns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      calcState.spaceKey = btn.dataset.space || "retail";
      calcState.spaceLabel = btn.textContent.trim();
      calcState.baseRate = Number(btn.dataset.rate || 13);
      updateCalculator();
    });
  });

  scopeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      scopeBtns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      calcState.scopeKey = btn.dataset.scope || "full";
      calcState.scopeLabel = btn.querySelector("strong")?.textContent.trim() || "전체 철거";
      calcState.scopeMult = Number(btn.dataset.mult || 1.0);
      updateCalculator();
    });
  });

  if (areaSlider) {
    areaSlider.addEventListener("input", () => {
      calcState.area = Number(areaSlider.value);
      updateCalculator();
    });
  }

  [
    [optNoElevator, "noElevator"],
    [optNightWork, "nightWork"],
    [optAsbestos, "asbestos"],
    [optSubsidy, "subsidy"]
  ].forEach(([el, key]) => {
    if (!el) return;
    el.addEventListener("change", () => {
      calcState[key] = el.checked;
      updateCalculator();
    });
  });

  // 초기 로드 시 1회만 URL 쿼리 파라미터 반영
  if (areaSlider) {
    const params = new URLSearchParams(window.location.search);
    const paramArea = Number(params.get("area"));
    if (paramArea >= 5 && paramArea <= 150) {
      calcState.area = Math.round(paramArea);
      areaSlider.value = String(calcState.area);
    }
    if (params.get("subsidy") === "1" && optSubsidy) {
      calcState.subsidy = true;
      optSubsidy.checked = true;
    }
    updateCalculator();
  }

  const applyCalcBtn = document.getElementById("applyCalcToModalBtn");
  if (applyCalcBtn) {
    applyCalcBtn.addEventListener("click", () => {
      const spaceMap = {
        retail: "상가·카페·식당",
        restaurant: "상가·카페·식당",
        office: "사무실·학원·병원",
        residential: "아파트·주택"
      };
      const extras = [];
      if (calcState.noElevator) extras.push("엘리베이터 없음");
      if (calcState.nightWork) extras.push("야간/휴일 작업");
      if (calcState.asbestos) extras.push("석면 조사 필요");
      if (calcState.subsidy && calcState.spaceKey !== "residential") extras.push("폐업지원금 상담 희망");

      openQuoteModal({
        spaceType: spaceMap[calcState.spaceKey] || "상가·카페·식당",
        area: `${calcState.area}평`,
        memo: `[견적계산기 연동] ${calcState.spaceLabel} / ${calcState.scopeLabel} / ${calcState.area}평 (${priceRangeEl?.textContent || ""})${extras.length ? " · 옵션: " + extras.join(", ") : ""}`
      });
    });
  }

  /* --------------------------------------------------------------------------
     6. 30초 폐업지원금 자가진단 위젯 (index.html)
     -------------------------------------------------------------------------- */
  const quizChecks = document.querySelectorAll('#subsidyQuiz input[type="checkbox"]');
  const quizResultBox = document.getElementById("quizResultBox");
  const quizResultTitle = document.getElementById("quizResultTitle");
  const quizResultDesc = document.getElementById("quizResultDesc");

  function updateQuizResult() {
    const checkedCount = Array.from(quizChecks).filter((c) => c.checked).length;
    if (!quizResultBox || !quizResultTitle || !quizResultDesc) return;

    if (checkedCount === 4) {
      quizResultBox.classList.remove("is-partial");
      quizResultBox.classList.add("is-eligible");
      quizResultTitle.textContent = "✅ 폐업지원금 신청 유력 대상입니다!";
      quizResultDesc.textContent =
        "4가지 핵심 기준을 모두 충족하셨습니다. 공고 예산 소진 전 무료 방문 실측과 함께 1:1 서류 컨설팅을 받아보세요.";
    } else if (checkedCount >= 2) {
      quizResultBox.classList.add("is-partial");
      quizResultBox.classList.remove("is-eligible");
      quizResultTitle.textContent = "🔎 세부 자격 요건 1:1 확인이 필요합니다";
      quizResultDesc.textContent =
        "일부 조건(임대차 형태, 운영 기간, 지자체 별도 지원사업 등)에 따라 대체 지원이 가능할 수 있습니다. 전담 매니저가 무료로 확인해 드립니다.";
    } else {
      quizResultBox.classList.add("is-partial");
      quizResultBox.classList.remove("is-eligible");
      quizResultTitle.textContent = "💡 자체 인프라 비용 절감 견적을 추천드립니다";
      quizResultDesc.textContent =
        "정부 폐업지원금 제외 대상이더라도 국토포레스 직영 시공 및 폐기물 인프라로 평균 20% 이상 절감된 확정가 견적을 안내받으실 수 있습니다.";
    }
  }

  quizChecks.forEach((chk) => chk.addEventListener("change", updateQuizResult));
  updateQuizResult();

  /* --------------------------------------------------------------------------
     6-B. 폐업지원금 전용 페이지(subsidy.html) 계산기 & 5문항 정밀 자가진단
     -------------------------------------------------------------------------- */
  const subPeriodBtns = document.querySelectorAll("#subPeriodGroup .calc-choice");
  const subSqmInput = document.getElementById("subSqmInput");
  const subPyeongInput = document.getElementById("subPyeongInput");
  const subAreaSlider = document.getElementById("subAreaSlider");
  const subCostSlider = document.getElementById("subCostSlider");

  if (subSqmInput && subPyeongInput && subAreaSlider && subCostSlider) {
    const subState = {
      cap: subsidyMaxNew,
      periodLabel: "2025.07.11 이후 폐업(예정)",
      sqm: 72,
      cost: 380
    };

    const subPyeongDisplay = document.getElementById("subPyeongDisplay");
    const subSqmDisplay = document.getElementById("subSqmDisplay");
    const subCostDisplay = document.getElementById("subCostDisplay");
    const subSummaryText = document.getElementById("subSummaryText");
    const subGrantAmount = document.getElementById("subGrantAmount");
    const subLimitExplain = document.getElementById("subLimitExplain");
    const subResSupply = document.getElementById("subResSupply");
    const subResVat = document.getElementById("subResVat");
    const subResNet = document.getElementById("subResNet");
    const subApplyModalBtn = document.getElementById("subApplyModalBtn");
    const subLinkToMainCalc = document.getElementById("subLinkToMainCalc");

    const params = new URLSearchParams(window.location.search);
    const qArea = Number(params.get("area"));
    const qCost = Number(params.get("cost"));
    if (qArea >= 3 && qArea <= 150) {
      subState.sqm = Number((qArea * 3.3058).toFixed(1));
    }
    if (qCost >= 100 && qCost <= 1000) {
      subState.cost = Math.round(qCost / 10) * 10;
      subCostSlider.value = String(subState.cost);
    }

    function updateSubsidyCalculator(source = "init") {
      const rawPyeong = subState.sqm / 3.3;
      const calcPyeong = Math.max(1, Math.ceil(rawPyeong));

      if (source !== "sqm") subSqmInput.value = String(Number(subState.sqm.toFixed(1)));
      if (source !== "pyeong") subPyeongInput.value = String(calcPyeong);
      if (source !== "slider") subAreaSlider.value = String(Math.min(60, Math.max(5, calcPyeong)));

      const areaLimit = calcPyeong * subsidyPerPyeong;
      const grant = Math.min(areaLimit, subState.cap, subState.cost);
      const vat = Math.round(subState.cost * 0.1);
      const netTotal = Math.max(0, subState.cost - grant) + vat;

      if (subPyeongDisplay) subPyeongDisplay.textContent = String(calcPyeong);
      if (subSqmDisplay) subSqmDisplay.textContent = `(${subState.sqm.toFixed(1)}㎡ · 올림 적용)`;
      if (subCostDisplay) subCostDisplay.textContent = subState.cost.toLocaleString("ko-KR");
      if (subSummaryText) {
        subSummaryText.textContent = `${subState.periodLabel} · 전용 ${calcPyeong}평(${subState.sqm.toFixed(1)}㎡) 기준`;
      }
      if (subGrantAmount) subGrantAmount.textContent = `${grant.toLocaleString("ko-KR")}만원`;
      if (subLimitExplain) {
        subLimitExplain.textContent = `면적 한도 ${areaLimit.toLocaleString("ko-KR")}만원 · 최대 한도 ${subState.cap}만원 · 공사비 ${subState.cost.toLocaleString("ko-KR")}만원 중 최저액`;
      }
      if (subResSupply) subResSupply.textContent = `${subState.cost.toLocaleString("ko-KR")}만원`;
      if (subResVat) subResVat.textContent = `${vat.toLocaleString("ko-KR")}만원`;
      if (subResNet) {
        subResNet.textContent = `${netTotal.toLocaleString("ko-KR")}만원 (VAT 포함)`;
      }
      if (subLinkToMainCalc) {
        const clamped = Math.min(150, Math.max(5, calcPyeong));
        subLinkToMainCalc.href = `./index.html?area=${clamped}&subsidy=1#calculator`;
      }
    }

    subPeriodBtns.forEach((btn, idx) => {
      if (idx === 0) btn.dataset.cap = String(subsidyMaxNew);
      if (idx === 1) btn.dataset.cap = String(subsidyMaxOld);
      btn.addEventListener("click", () => {
        subPeriodBtns.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        subState.cap = Number(btn.dataset.cap || subsidyMaxNew);
        subState.periodLabel = btn.dataset.periodLabel || "2025.07.11 이후 폐업(예정)";
        updateSubsidyCalculator("period");
      });
    });

    subSqmInput.addEventListener("input", () => {
      const val = parseFloat(subSqmInput.value);
      if (!Number.isNaN(val) && val > 0) {
        subState.sqm = Math.min(500, Math.max(5, val));
        updateSubsidyCalculator("sqm");
      }
    });

    subPyeongInput.addEventListener("input", () => {
      const val = parseFloat(subPyeongInput.value);
      if (!Number.isNaN(val) && val > 0) {
        subState.sqm = Math.min(500, Math.max(5, val * 3.3));
        updateSubsidyCalculator("pyeong");
      }
    });

    subAreaSlider.addEventListener("input", () => {
      const py = Number(subAreaSlider.value);
      subState.sqm = Number((py * 3.3).toFixed(1));
      updateSubsidyCalculator("slider");
    });

    subCostSlider.addEventListener("input", () => {
      subState.cost = Number(subCostSlider.value);
      updateSubsidyCalculator("cost");
    });

    if (subApplyModalBtn) {
      subApplyModalBtn.addEventListener("click", () => {
        const calcPyeong = Math.max(1, Math.ceil(subState.sqm / 3.3));
        openQuoteModal({
          spaceType: "폐업지원금 1:1 컨설팅",
          area: `${calcPyeong}평 (${subState.sqm.toFixed(1)}㎡)`,
          memo: `[폐업지원금 계산기 연동] ${subState.periodLabel} / 전용 ${calcPyeong}평 / 예상공사비 ${subState.cost}만원 / 예상지원금 ${subGrantAmount?.textContent || ""}`
        });
      });
    }

    updateSubsidyCalculator("init");
  }

  const detailQuizInputs = document.querySelectorAll('#subsidyDetailQuiz input[type="checkbox"]');
  const detailQuizBox = document.getElementById("detailQuizResultBox");
  const detailQuizTitle = document.getElementById("detailQuizTitle");
  const detailQuizDesc = document.getElementById("detailQuizDesc");
  const detailQuizConsultBtn = document.getElementById("detailQuizConsultBtn");

  if (detailQuizInputs.length && detailQuizBox && detailQuizTitle && detailQuizDesc) {
    function updateDetailQuiz() {
      const states = Array.from(detailQuizInputs).map((el) => el.checked);
      const count = states.filter(Boolean).length;
      const beforeStartOk = states[4];

      if (count === 5) {
        detailQuizBox.classList.remove("is-partial");
        detailQuizBox.classList.add("is-eligible");
        detailQuizTitle.textContent = `✅ 최대 ${subsidyMaxNew}만 원 폐업지원금 신청 유력 대상입니다!`;
        detailQuizDesc.textContent =
          "5가지 핵심 요건을 모두 충족하셨습니다. 공고 예산이 조기 소진되기 전에 소상공인24 신청 가이드와 무료 방문 실측을 함께 받아보세요.";
      } else if (!beforeStartOk && count >= 3) {
        detailQuizBox.classList.add("is-partial");
        detailQuizBox.classList.remove("is-eligible");
        detailQuizTitle.textContent = "⚠️ 철거 착수 여부에 따른 예외 인정 확인이 시급합니다!";
        detailQuizDesc.textContent =
          "원칙적으로 철거 착수 전 신청이 기준이지만, 진행 단계·증빙 확보 여부에 따라 대응 방법이 달라집니다. 작업을 멈추시고 즉시 전담 매니저에게 확인받으세요.";
      } else if (count >= 3) {
        detailQuizBox.classList.add("is-partial");
        detailQuizBox.classList.remove("is-eligible");
        detailQuizTitle.textContent = "🔎 세부 자격 요건 1:1 검토가 필요합니다";
        detailQuizDesc.textContent =
          "미충족 항목에 따라 희망리턴패키지 또는 지자체별 별도 폐업·철거 지원사업 연계 가능 여부를 무료로 확인해 드립니다.";
      } else {
        detailQuizBox.classList.add("is-partial");
        detailQuizBox.classList.remove("is-eligible");
        detailQuizTitle.textContent = "💡 국토포레스 직영 절감 견적을 추천드립니다";
        detailQuizDesc.textContent =
          "정부 점포철거비 제외 대상에 해당하더라도 자체 폐기물 인프라와 직영 시공으로 평균 20% 이상 절감된 확정가 견적을 안내해 드립니다.";
      }
    }

    detailQuizInputs.forEach((chk) => chk.addEventListener("change", updateDetailQuiz));
    updateDetailQuiz();

    if (detailQuizConsultBtn) {
      detailQuizConsultBtn.addEventListener("click", () => {
        const checkedCount = Array.from(detailQuizInputs).filter((el) => el.checked).length;
        openQuoteModal({
          spaceType: "폐업지원금 1:1 컨설팅",
          memo: `[폐업지원금 5문항 자가진단] ${checkedCount}/5 항목 충족 · 자격 및 서류 1:1 확인 요청`
        });
      });
    }
  }

  /* --------------------------------------------------------------------------
     7. 포트폴리오 렌더링 + 필터 + Before/After 상세 모달
     -------------------------------------------------------------------------- */
  const portfolioGrid = document.getElementById("portfolioGrid");
  const filterPills = document.querySelectorAll("[data-filter]");
  const portfolioModal = document.getElementById("portfolioModal");
  const portfolioModalBody = document.getElementById("portfolioModalBody");

  function renderPortfolio(filter = "all") {
    if (!portfolioGrid) return;
    const filtered =
      filter === "all"
        ? PORTFOLIO_ITEMS
        : PORTFOLIO_ITEMS.filter((item) => item.category === filter);

    portfolioGrid.innerHTML = filtered
      .map(
        (item) => `
      <article class="portfolio-card" data-portfolio-id="${escapeHtml(item.id)}" tabindex="0" role="button" aria-label="${escapeHtml(item.title)} 상세 보기">
        <div class="portfolio-card__thumb">
          <img src="${escapeHtml(item.afterImg)}" alt="${escapeHtml(item.title)}" loading="lazy" />
          <span class="portfolio-card__badge">${escapeHtml(item.categoryLabel)} · ${escapeHtml(item.region)}</span>
          ${item.hasBA && item.beforeImg ? '<span class="portfolio-card__ba">Before / After 비교</span>' : ""}
        </div>
        <div class="portfolio-card__body">
          <div class="portfolio-card__meta">
            <span>${escapeHtml(item.area)}</span>
            <span>·</span>
            <span>소요 ${escapeHtml(item.duration)}</span>
            <span>·</span>
            <span>${escapeHtml(item.subsidy)}</span>
          </div>
          <h3 class="portfolio-card__title">${escapeHtml(item.title)}</h3>
          <p class="portfolio-card__desc">${escapeHtml(item.summary)}</p>
          <div class="portfolio-card__foot">
            <span>${escapeHtml(item.budget)}</span>
            <span class="text-primary">상세 공정 보기 →</span>
          </div>
        </div>
      </article>
    `
      )
      .join("");

    portfolioGrid.querySelectorAll(".portfolio-card").forEach((card) => {
      const open = () => openPortfolioDetail(card.dataset.portfolioId);
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });
  }

  function openPortfolioDetail(id) {
    const item = PORTFOLIO_ITEMS.find((p) => p.id === id);
    if (!item || !portfolioModal || !portfolioModalBody) return;

    const visualHtml = item.hasBA && item.beforeImg
      ? `
        <div class="ba-slider" id="baSlider">
          <img src="${escapeHtml(item.afterImg)}" alt="${escapeHtml(item.title)} 시공 후" class="ba-slider__img" />
          <div class="ba-slider__before-wrap" id="baBeforeWrap">
            <img src="${escapeHtml(item.beforeImg)}" alt="${escapeHtml(item.title)} 시공 전" class="ba-slider__img" />
          </div>
          <div class="ba-slider__divider" id="baDivider">
            <div class="ba-slider__handle">↔</div>
          </div>
          <span class="ba-slider__label ba-slider__label--before">BEFORE 시공 전</span>
          <span class="ba-slider__label ba-slider__label--after">AFTER 원상복구 완료</span>
          <input type="range" class="ba-slider__range" id="baRange" min="5" max="95" value="50" aria-label="시공 전후 비교 슬라이더" />
        </div>
      `
      : `
        <div class="ba-slider">
          <img src="${escapeHtml(item.afterImg)}" alt="${escapeHtml(item.title)} 시공 현장" class="ba-slider__img" />
          <span class="ba-slider__label ba-slider__label--after">시공 완료 현장</span>
        </div>
      `;

    portfolioModalBody.innerHTML = `
      <div class="modal__head">
        <span class="badge badge--blue">${escapeHtml(item.categoryLabel)} · ${escapeHtml(item.region)}</span>
        <h3 id="portfolioModalTitle">${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.summary)}</p>
      </div>
      ${visualHtml}
      <div class="portfolio-detail__meta">
        <div><span>현장 위치</span><strong>${escapeHtml(item.region)}</strong></div>
        <div><span>전용 면적</span><strong>${escapeHtml(item.area)}</strong></div>
        <div><span>시공 기간</span><strong>${escapeHtml(item.duration)}</strong></div>
        <div><span>정산 조건</span><strong>${escapeHtml(item.budget)}</strong></div>
      </div>
      <h4 style="margin: 0 0 8px; color: #0B1E3B;">주요 시공 내역</h4>
      <ul class="portfolio-detail__list">
        ${(item.tasks || []).map((t) => `<li>${escapeHtml(t)}</li>`).join("")}
      </ul>
      <button type="button" class="btn btn--primary btn--lg btn--full" id="portfolioQuoteBtn">
        이 사례와 비슷한 조건으로 무료 실측 신청하기
      </button>
    `;

    const baRange = document.getElementById("baRange");
    const baBeforeWrap = document.getElementById("baBeforeWrap");
    const baDivider = document.getElementById("baDivider");
    if (baRange && baBeforeWrap && baDivider) {
      baRange.addEventListener("input", () => {
        const val = Number(baRange.value);
        baBeforeWrap.style.clipPath = `inset(0 ${100 - val}% 0 0)`;
        baDivider.style.left = `${val}%`;
      });
    }

    const portfolioQuoteBtn = document.getElementById("portfolioQuoteBtn");
    if (portfolioQuoteBtn) {
      portfolioQuoteBtn.addEventListener("click", () => {
        closeAllModals();
        openQuoteModal({
          area: item.area,
          region: item.region,
          memo: `[시공사례 문의] ${item.title} 유사 조건 견적 요청`
        });
      });
    }

    openModal(portfolioModal);
  }

  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      filterPills.forEach((p) => p.classList.remove("is-active"));
      pill.classList.add("is-active");
      renderPortfolio(pill.dataset.filter || "all");
    });
  });

  renderPortfolio("all");

  /* --------------------------------------------------------------------------
     8. FAQ 아코디언 (동적 요소 포함 이벤트 위임)
     -------------------------------------------------------------------------- */
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".faq-q");
    if (!btn) return;
    const list = btn.closest(".faq-list");
    const item = btn.closest(".faq-item");
    if (!list || !item) return;
    const wasOpen = item.classList.contains("is-open");
    list.querySelectorAll(".faq-item").forEach((el) => {
      el.classList.remove("is-open");
      el.querySelector(".faq-q")?.setAttribute("aria-expanded", "false");
    });
    if (!wasOpen) {
      item.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
    }
  });

  /* --------------------------------------------------------------------------
     8.5. 고객 직접 만족도 · 후기 작성 및 실시간 반영
     -------------------------------------------------------------------------- */
  const STAR_LABELS = {
    5: "5.0점 · 매우 만족합니다!",
    4: "4.0점 · 만족합니다",
    3: "3.0점 · 보통입니다",
    2: "2.0점 · 다소 아쉽습니다",
    1: "1.0점 · 개선이 필요합니다"
  };

  let remoteCustomerReviews = [];
  let attachedReviewPhoto = "";

  function loadCustomerReviews() {
    try {
      const raw = localStorage.getItem(CUSTOMER_REVIEWS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCustomerReviews(list) {
    try {
      localStorage.setItem(CUSTOMER_REVIEWS_KEY, JSON.stringify(list.slice(0, 60)));
      return { ok: true, droppedPhoto: false };
    } catch {
      try {
        const trimmed = list.slice(0, 60).map((item, idx) => (idx === 0 ? { ...item, photo: "" } : item));
        localStorage.setItem(CUSTOMER_REVIEWS_KEY, JSON.stringify(trimmed));
        return { ok: true, droppedPhoto: true };
      } catch {
        return { ok: false, droppedPhoto: true };
      }
    }
  }

  function starsFromRating(rating) {
    const n = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
    return "★".repeat(n) + "☆".repeat(5 - n);
  }

  function ratingFromReview(review) {
    if (review && Number(review.rating) >= 1 && Number(review.rating) <= 5) {
      return Number(review.rating);
    }
    const str = String(review?.stars || "★★★★★");
    const count = (str.match(/★/g) || []).length;
    return count >= 1 && count <= 5 ? count : 5;
  }

  function isSafeImageSrc(src) {
    if (!src || typeof src !== "string") return false;
    const s = src.trim();
    return (
      s.startsWith("data:image/") ||
      s.startsWith("./") ||
      s.startsWith("/") ||
      s.startsWith("https://") ||
      s.startsWith("http://")
    );
  }

  function maskAuthorName(rawName) {
    const trimmed = String(rawName || "").trim();
    if (!trimmed) return "익명";
    const parts = trimmed.split(/\s+/);
    const first = parts[0];
    let masked = first;
    if (first.length === 2) {
      masked = `${first[0]}○`;
    } else if (first.length >= 3) {
      masked = `${first[0]}${"○".repeat(first.length - 2)}${first[first.length - 1]}`;
    }
    parts[0] = masked;
    return parts.join(" ");
  }

  function formatReviewDate(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}.${m}.${d}`;
  }

  function compressReviewPhoto(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxW = 720;
          const scale = Math.min(1, maxW / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.72));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function renderAllReviews(highlightId = "") {
    const reviewGrid = document.getElementById("reviewGrid");
    if (!reviewGrid) return;

    const localCustomer = loadCustomerReviews();
    const localIds = new Set(localCustomer.map((r) => r.id).filter(Boolean));
    const baseItems = Array.isArray(REVIEWS_DATA.items) ? REVIEWS_DATA.items : [];

    const merged = [];
    const seen = new Set();

    const addUnique = (item, source) => {
      if (!item || typeof item !== "object") return;
      const key = item.id || `${item.tag}|${item.quote}|${item.author}`;
      if (seen.has(key)) return;
      seen.add(key);
      merged.push({ ...item, _source: source });
    };

    localCustomer.forEach((r) => addUnique(r, "local"));
    remoteCustomerReviews.forEach((r) => addUnique(r, "remote"));
    baseItems.forEach((r) => addUnique(r, "base"));

    if (merged.length) {
      reviewGrid.innerHTML = merged
        .map((r) => {
          const rating = ratingFromReview(r);
          const starsText = r.stars || starsFromRating(rating);
          const isCustomerPost = r._source === "local" || r._source === "remote" || r.isCustomer;
          const canDeleteOwn = r._source === "local" && r.id && localIds.has(r.id);
          const isNew = Boolean(highlightId && r.id === highlightId);
          const photoHtml = isSafeImageSrc(r.photo)
            ? `<div class="review-card__photo"><img src="${escapeHtml(r.photo)}" alt="고객 시공 만족도 후기 사진" loading="lazy" /></div>`
            : "";

          return `
        <article class="review-card reveal is-visible${isNew ? " review-card--new" : ""}">
          <div class="review-card__top">
            <span class="review-card__tag">${escapeHtml(r.tag)}</span>
            <span class="review-card__stars" aria-label="별점 ${rating}점">${escapeHtml(starsText)} <small>${rating.toFixed(1)}</small></span>
          </div>
          ${
            isCustomerPost
              ? `<div class="review-card__badges">${isNew ? '<span class="review-pill review-pill--new">NEW</span>' : ""}<span class="review-pill">고객 직접 등록</span></div>`
              : ""
          }
          <h3 class="review-card__quote">${escapeHtml(r.quote)}</h3>
          ${photoHtml}
          <p class="review-card__body">${escapeHtml(r.body)}</p>
          <div class="review-card__foot">
            <span class="review-card__author">${escapeHtml(r.author)}</span>
            ${
              canDeleteOwn
                ? `<button type="button" class="review-card__del" data-delete-customer-review="${escapeHtml(r.id)}">삭제</button>`
                : ""
            }
          </div>
        </article>
      `;
        })
        .join("");
    }

    const scoreEl = document.getElementById("liveRatingScore");
    const starsEl = document.getElementById("liveRatingStars");
    const countEl = document.getElementById("liveReviewCount");
    const hasExtraReviews = localCustomer.length > 0 || remoteCustomerReviews.length > 0;

    if (countEl) {
      countEl.textContent = `총 ${merged.length}건`;
    }
    if (scoreEl && merged.length) {
      const avg = hasExtraReviews
        ? (merged.reduce((acc, item) => acc + ratingFromReview(item), 0) / merged.length).toFixed(1)
        : String(REVIEWS_DATA.ratingScore || "4.9");
      scoreEl.textContent = avg;
      if (starsEl) {
        const rounded = Math.min(5, Math.max(1, Math.round(Number(avg) || 5)));
        starsEl.textContent = starsFromRating(rounded);
        starsEl.setAttribute("aria-label", `별점 5점 만점에 ${avg}점`);
      }
    }
  }

  async function loadRemoteReviews() {
    const apiUrl = (INTEGRATIONS.reviewApiUrl || "").trim();
    if (!apiUrl) return;
    try {
      const res = await fetch(apiUrl, { headers: { Accept: "application/json" } });
      if (!res.ok) return;
      const payload = await res.json();
      const items = Array.isArray(payload) ? payload : Array.isArray(payload?.items) ? payload.items : [];
      if (items.length) {
        remoteCustomerReviews = items;
        renderAllReviews();
      }
    } catch {
      // ignore offline/CORS errors
    }
  }

  async function syncCustomerReviewRemote(review) {
    const apiUrl = (INTEGRATIONS.reviewApiUrl || "").trim();
    const endpoint = (INTEGRATIONS.formEndpoint || "").trim();
    const web3Key = (INTEGRATIONS.web3formsKey || "").trim();
    let syncedApi = false;

    if (apiUrl) {
      try {
        const res = await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(review)
        });
        if (res.ok) syncedApi = true;
      } catch {
        // ignore network errors
      }
    }

    const notifyPayload = {
      type: "고객 만족도 후기",
      rating: `${review.rating}점 (${review.stars})`,
      tag: review.tag,
      quote: review.quote,
      body: review.body,
      author: review.author,
      createdAt: review.createdAt
    };

    if (endpoint) {
      try {
        await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            _subject: `[국토포레스 고객만족도] ${review.stars} ${review.tag}`,
            ...notifyPayload
          })
        });
      } catch {
        // ignore
      }
    } else if (web3Key) {
      try {
        await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            access_key: web3Key,
            subject: `[국토포레스 고객만족도] ${review.stars} ${review.tag}`,
            from_name: COMPANY.legalName || "주식회사 국토포레스 홈페이지",
            ...notifyPayload
          })
        });
      } catch {
        // ignore
      }
    }

    return syncedApi;
  }

  const reviewGridEl = document.getElementById("reviewGrid");
  if (reviewGridEl) {
    reviewGridEl.addEventListener("click", (e) => {
      const delBtn = e.target.closest("[data-delete-customer-review]");
      if (!delBtn) return;
      const targetId = delBtn.getAttribute("data-delete-customer-review");
      if (!targetId) return;
      if (!window.confirm("내가 등록한 이 만족도 후기를 삭제할까요?")) return;
      const next = loadCustomerReviews().filter((r) => r.id !== targetId);
      saveCustomerReviews(next);
      renderAllReviews();
    });
  }

  const starPicker = document.getElementById("reviewStarPicker");
  const ratingInput = document.getElementById("reviewRatingInput");
  const starLabel = document.getElementById("reviewStarLabel");

  function setReviewStarValue(val) {
    const score = Math.min(5, Math.max(1, Number(val) || 5));
    if (ratingInput) ratingInput.value = String(score);
    if (starLabel) starLabel.textContent = STAR_LABELS[score] || `${score}.0점`;
    if (starPicker) {
      starPicker.querySelectorAll(".star-picker__btn").forEach((btn) => {
        const s = Number(btn.getAttribute("data-star"));
        btn.classList.toggle("is-active", s <= score);
        btn.setAttribute("aria-checked", String(s === score));
      });
    }
  }

  if (starPicker) {
    starPicker.querySelectorAll(".star-picker__btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setReviewStarValue(btn.getAttribute("data-star"));
      });
    });
  }

  const reviewPhotoInput = document.getElementById("reviewPhotoInput");
  const reviewPhotoPreviewWrap = document.getElementById("reviewPhotoPreviewWrap");
  const reviewPhotoPreview = document.getElementById("reviewPhotoPreview");
  const reviewPhotoHint = document.getElementById("reviewPhotoHint");
  const reviewPhotoRemoveBtn = document.getElementById("reviewPhotoRemoveBtn");

  function resetReviewPhoto() {
    attachedReviewPhoto = "";
    if (reviewPhotoInput) reviewPhotoInput.value = "";
    if (reviewPhotoPreviewWrap) reviewPhotoPreviewWrap.hidden = true;
    if (reviewPhotoPreview) reviewPhotoPreview.removeAttribute("src");
    if (reviewPhotoHint) reviewPhotoHint.textContent = "휴대폰·PC 사진을 올리면 자동으로 최적화됩니다.";
  }

  if (reviewPhotoInput) {
    reviewPhotoInput.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (reviewPhotoHint) reviewPhotoHint.textContent = "사진을 최적화하는 중입니다...";
      try {
        attachedReviewPhoto = await compressReviewPhoto(file);
        if (reviewPhotoPreview) reviewPhotoPreview.src = attachedReviewPhoto;
        if (reviewPhotoPreviewWrap) reviewPhotoPreviewWrap.hidden = false;
        if (reviewPhotoHint) reviewPhotoHint.textContent = `${file.name} 첨부 완료`;
      } catch {
        resetReviewPhoto();
        if (reviewPhotoHint) reviewPhotoHint.textContent = "사진을 불러오지 못했습니다. 다른 이미지로 시도해 주세요.";
      }
    });
  }

  if (reviewPhotoRemoveBtn) {
    reviewPhotoRemoveBtn.addEventListener("click", resetReviewPhoto);
  }

  const jumpToReviewFormBtn = document.getElementById("jumpToReviewFormBtn");
  if (jumpToReviewFormBtn) {
    jumpToReviewFormBtn.addEventListener("click", (e) => {
      const card = document.getElementById("reviewWriteCard");
      if (!card) return;
      e.preventDefault();
      card.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => {
        document.getElementById("reviewRegion")?.focus();
      }, 350);
    });
  }

  const customerReviewForm = document.getElementById("customerReviewForm");
  const reviewFormStatus = document.getElementById("reviewFormStatus");

  if (customerReviewForm) {
    customerReviewForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      let isValid = true;
      customerReviewForm.querySelectorAll("[required]").forEach((field) => {
        field.classList.remove("is-error");
        if (!field.value.trim()) {
          field.classList.add("is-error");
          isValid = false;
        }
      });

      if (!isValid) {
        customerReviewForm.querySelector(".is-error")?.focus();
        return;
      }

      const submitBtn = document.getElementById("reviewSubmitBtn");
      const originalText = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "만족도 등록 중...";
      }

      const fd = new FormData(customerReviewForm);
      const rating = Math.min(5, Math.max(1, Number(fd.get("rating") || 5)));
      const region = String(fd.get("region") || "").trim();
      const spaceType = String(fd.get("spaceType") || "상가·카페·식당 원상복구").trim();
      const area = String(fd.get("area") || "").trim();
      const rawAuthor = String(fd.get("author") || "").trim();
      const maskChecked = Boolean(fd.get("maskName"));
      const rawQuote = String(fd.get("quote") || "").trim();
      const body = String(fd.get("body") || "").trim();

      const displayAuthor = maskChecked ? maskAuthorName(rawAuthor) : rawAuthor;
      const formattedQuote = /^[“"']/.test(rawQuote) ? rawQuote : `“${rawQuote}”`;
      const newReview = {
        id: `R${Date.now()}`,
        tag: `${region} · ${spaceType}${area ? " " + area : ""}`,
        rating,
        stars: starsFromRating(rating),
        quote: formattedQuote,
        body,
        author: `${displayAuthor} 고객님 · ${formatReviewDate()}`,
        photo: attachedReviewPhoto || "",
        createdAt: new Date().toISOString(),
        isCustomer: true
      };

      const existing = loadCustomerReviews();
      existing.unshift(newReview);
      const saveResult = saveCustomerReviews(existing);
      await syncCustomerReviewRemote(newReview);

      renderAllReviews(newReview.id);
      customerReviewForm.reset();
      setReviewStarValue(5);
      resetReviewPhoto();

      if (reviewFormStatus) {
        reviewFormStatus.hidden = false;
        reviewFormStatus.textContent = saveResult.droppedPhoto
          ? "✓ 만족도와 후기가 등록되었습니다! (브라우저 용량 제한으로 사진은 제외되고 글만 등록되었습니다.)"
          : "✓ 소중한 철거 만족도와 후기가 바로 등록되었습니다! 위 후기 목록에서 확인하실 수 있습니다.";
      }

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }

      reviewGridEl?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  renderAllReviews();
  loadRemoteReviews();

  /* --------------------------------------------------------------------------
     9. 모달 공통 관리 & 실전 웹 폼 전송 처리
     -------------------------------------------------------------------------- */
  const quoteModal = document.getElementById("quoteModal");
  const legalModal = document.getElementById("legalModal");
  const successModal = document.getElementById("successModal");
  const adminLoginModal = document.getElementById("adminLoginModal");
  const allModals = [quoteModal, portfolioModal, legalModal, successModal, adminLoginModal].filter(Boolean);

  function openModal(modal) {
    if (!modal) return;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeAllModals() {
    allModals.forEach((m) => {
      m.hidden = true;
    });
    document.body.style.overflow = "";
  }

  function openQuoteModal(prefill = {}) {
    const spaceEl = document.getElementById("modalSpace");
    const areaEl = document.getElementById("modalArea");
    const regionEl = document.getElementById("modalRegion");
    const memoEl = document.getElementById("modalMemo");

    if (spaceEl && prefill.spaceType) {
      const hasOption = Array.from(spaceEl.options).some((o) => o.value === prefill.spaceType);
      if (hasOption) spaceEl.value = prefill.spaceType;
    }
    if (areaEl && prefill.area !== undefined) areaEl.value = prefill.area;
    if (regionEl && prefill.region !== undefined) regionEl.value = prefill.region;
    if (memoEl && prefill.memo !== undefined) memoEl.value = prefill.memo;

    openModal(quoteModal);
  }

  document.querySelectorAll("[data-open-quote-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = btn.getAttribute("data-open-quote-modal");
      openQuoteModal(preset ? { spaceType: preset } : {});
    });
  });

  document.querySelectorAll("[data-open-legal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-open-legal");
      const data = LEGAL_CONTENT[key];
      if (!data) return;
      document.getElementById("legalModalTitle").textContent = data.title;
      document.getElementById("legalModalBody").innerHTML = data.html;
      openModal(legalModal);
    });
  });

  /* 홈페이지 관리자 / 수정·웹배포 가이드 바로 들어가기 모달 */
  const adminLoginForm = document.getElementById("adminLoginForm");
  const adminLoginPin = document.getElementById("adminLoginPin");
  const adminLoginErr = document.getElementById("adminLoginErr");
  const adminLoginTitle = document.getElementById("adminLoginModalTitle");
  const adminLoginDesc = document.getElementById("adminLoginModalDesc");
  const adminLoginSubmit = document.getElementById("adminLoginSubmit");
  const adminTargetTabs = document.querySelectorAll("[data-admin-target]");
  let currentAdminTarget = "admin";

  function setAdminLoginTarget(target) {
    currentAdminTarget = target === "guide" ? "guide" : "admin";
    adminTargetTabs.forEach((tab) => {
      const isActive = tab.getAttribute("data-admin-target") === currentAdminTarget;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
    });
    if (adminLoginTitle) {
      adminLoginTitle.textContent =
        currentAdminTarget === "guide" ? "수정·웹배포 가이드 로그인" : "관리자 바로 들어가기";
    }
    if (adminLoginDesc) {
      adminLoginDesc.textContent =
        currentAdminTarget === "guide"
          ? "관리자 비밀번호를 입력하시면 수정·웹배포 가이드로 바로 이동합니다."
          : "관리자 비밀번호를 입력하시면 홈페이지 관리센터로 바로 이동합니다.";
    }
    if (adminLoginSubmit) {
      adminLoginSubmit.textContent =
        currentAdminTarget === "guide" ? "수정·웹배포 가이드 열기" : "관리자 센터 들어가기";
    }
    if (adminLoginErr) adminLoginErr.textContent = "";
  }

  function openAdminLoginModal(target = "admin") {
    if (!adminLoginModal) return;
    setAdminLoginTarget(target);
    if (adminLoginPin) adminLoginPin.value = "";
    if (adminLoginErr) adminLoginErr.textContent = "";
    openModal(adminLoginModal);
    setTimeout(() => {
      if (adminLoginPin) adminLoginPin.focus();
    }, 30);
  }

  document.querySelectorAll("[data-open-admin-modal]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const target = btn.getAttribute("data-open-admin-modal") || "admin";
      openAdminLoginModal(target);
    });
  });

  adminTargetTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      setAdminLoginTarget(tab.getAttribute("data-admin-target") || "admin");
      if (adminLoginPin) adminLoginPin.focus();
    });
  });

  function getExpectedAdminPin() {
    try {
      const rawDraft = localStorage.getItem(DRAFT_KEY);
      if (rawDraft) {
        const parsed = JSON.parse(rawDraft);
        if (parsed && parsed.adminPin) {
          return String(parsed.adminPin);
        }
      }
    } catch {
      // ignore storage errors
    }
    return String(SITE_DATA.adminPin || "1234");
  }

  if (adminLoginForm && adminLoginPin) {
    adminLoginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const expectedPin = getExpectedAdminPin();
      if (adminLoginPin.value.trim() === expectedPin) {
        if (adminLoginErr) adminLoginErr.textContent = "";
        if (currentAdminTarget === "guide") {
          sessionStorage.setItem("kukto_guide_ok", "1");
          window.location.href = "./guide.html";
        } else {
          sessionStorage.setItem("kukto_admin_ok", "1");
          window.location.href = "./admin.html";
        }
      } else {
        if (adminLoginErr) adminLoginErr.textContent = "비밀번호가 일치하지 않습니다.";
        adminLoginPin.select();
      }
    });
  }

  document.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", closeAllModals);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllModals();
  });

  function formatPhone(value) {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    if (digits.length <= 3) return digits;
    if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
  }

  document.querySelectorAll('input[type="tel"]').forEach((input) => {
    input.addEventListener("input", () => {
      input.value = formatPhone(input.value);
    });
  });

  async function sendRemoteQuote(record) {
    const endpoint = (INTEGRATIONS.formEndpoint || "").trim();
    const web3Key = (INTEGRATIONS.web3formsKey || "").trim();

    if (endpoint) {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            _subject: `[국토포레스 견적신청] ${record.region} ${record.spaceType} (${record.name})`,
            ...record
          })
        });
        return res.ok ? "remote" : "local";
      } catch {
        return "local";
      }
    }

    if (web3Key) {
      try {
        const res = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            access_key: web3Key,
            subject: `[국토포레스 견적신청] ${record.region} ${record.spaceType} (${record.name})`,
            from_name: COMPANY.legalName || "주식회사 국토포레스 홈페이지",
            ...record
          })
        });
        return res.ok ? "remote" : "local";
      } catch {
        return "local";
      }
    }

    return "local";
  }

  let lastSubmittedText = "";

  function handleQuoteSubmit(form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      let isValid = true;
      const requiredFields = form.querySelectorAll("[required]");
      requiredFields.forEach((field) => {
        field.classList.remove("is-error");
        if (field.type === "checkbox" && !field.checked) {
          isValid = false;
        } else if (field.type !== "checkbox" && !field.value.trim()) {
          field.classList.add("is-error");
          isValid = false;
        } else if (field.type === "tel" && field.value.replace(/\D/g, "").length < 9) {
          field.classList.add("is-error");
          isValid = false;
        }
      });

      if (!isValid) {
        const firstErr = form.querySelector(".is-error");
        firstErr?.focus();
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "접수 전송 중...";
      }

      const fd = new FormData(form);
      const record = {
        id: `Q${Date.now().toString().slice(-6)}`,
        submittedAt: new Date().toLocaleString("ko-KR"),
        page: document.body.classList.contains("page-subsidy") ? "폐업지원금 페이지" : "메인 페이지",
        spaceType: String(fd.get("spaceType") || "상가·카페·식당"),
        region: String(fd.get("region") || "-"),
        area: String(fd.get("area") || "실측 시 확인"),
        name: String(fd.get("name") || "-"),
        phone: String(fd.get("phone") || "-"),
        schedule: String(fd.get("schedule") || "빠른 상담 희망"),
        needSubsidy: fd.get("needSubsidy") ? "신청 희망" : "일반 견적",
        memo: String(fd.get("memo") || "")
      };

      const deliveryMode = await sendRemoteQuote(record);
      record.delivery = deliveryMode === "remote" ? "온라인 전송 완료" : "로컬 접수함 저장";

      try {
        const prev = JSON.parse(localStorage.getItem(QUOTES_KEY) || "[]");
        prev.unshift(record);
        localStorage.setItem(QUOTES_KEY, JSON.stringify(prev.slice(0, 100)));
      } catch {
        // private mode ignore
      }

      lastSubmittedText = [
        `[${COMPANY.brandName || "국토포레스 철거"} 무료 실측 신청]`,
        `• 유형/면적: ${record.spaceType} (${record.area})`,
        `• 현장 지역: ${record.region}`,
        `• 희망 시기: ${record.schedule}`,
        `• 성함/연락처: ${record.name} / ${record.phone}`,
        `• 폐업지원금: ${record.needSubsidy}`,
        record.memo ? `• 참고사항: ${record.memo}` : ""
      ]
        .filter(Boolean)
        .join("\n");

      const descEl = document.getElementById("successModalDesc");
      if (descEl) {
        descEl.textContent = INTEGRATIONS.responseNote || "담당 직영 팀장이 확인 후 영업시간 기준 1~2시간 이내에 연락드리겠습니다.";
      }

      const summaryEl = document.getElementById("successModalSummary");
      if (summaryEl) {
        summaryEl.innerHTML = `
          <div><strong>접수 번호:</strong> ${escapeHtml(record.id)}</div>
          <div><strong>신청 유형:</strong> ${escapeHtml(record.spaceType)} (${escapeHtml(record.area)})</div>
          <div><strong>현장 지역:</strong> ${escapeHtml(record.region)}</div>
          <div><strong>성함 / 연락처:</strong> ${escapeHtml(record.name)} · ${escapeHtml(record.phone)}</div>
          <div><strong>폐업지원금 안내:</strong> ${escapeHtml(record.needSubsidy)}</div>
        `;
      }

      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }

      form.reset();
      closeAllModals();
      openModal(successModal);
    });
  }

  ["heroQuoteForm", "modalQuoteForm"].forEach((id) => {
    const form = document.getElementById(id);
    if (form) handleQuoteSubmit(form);
  });

  // 접수 요약 복사 버튼
  document.addEventListener("click", (e) => {
    const copyBtn = e.target.closest("[data-copy-quote]");
    if (!copyBtn || !lastSubmittedText) return;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(lastSubmittedText).then(() => {
        const prev = copyBtn.textContent;
        copyBtn.textContent = "✓ 접수 내용 복사 완료!";
        setTimeout(() => {
          copyBtn.textContent = prev;
        }, 2000);
      });
    }
  });
})();
