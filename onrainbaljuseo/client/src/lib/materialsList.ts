// 자재명 목록
export const materialNames = [
  "전선",
  "콘센트",
  "스위치",
  "차단기",
  "분전반",
  "LED 조명",
  "배관",
  "배선함",
  "전선관",
  "전선관 부속",
  "결선단자",
  "누전차단기",
  "누전경보기",
  "절연테이프",
  "콘센트 박스",
  "스위치 박스",
  "케이블 타이",
  "전기테이프",
  "몰드",
  "접지봉",
  "접지선",
  "릴레이",
  "타이머",
  "버튼 스위치",
  "자동제어반"
];

// 규격 목록
export const materialSpecs = [
  "HIV 2.5SQ (백색)",
  "HIV 2.5SQ (흑색)",
  "HIV 2.5SQ (적색)",
  "HIV 2.5SQ (청색)",
  "HIV 1.5SQ (백색)",
  "HIV 1.5SQ (흑색)",
  "HIV 1.5SQ (적색)",
  "HIV 1.5SQ (청색)",
  "HFIX 1.5SQ",
  "HFIX 2.5SQ",
  "CV 6SQ 3C",
  "CV 10SQ 3C",
  "CV 16SQ 3C",
  "CV 25SQ 3C",
  "CV 35SQ 3C",
  "매입형 2구",
  "매입형 3구",
  "방우형 2구",
  "방우형 3구",
  "접지형 2구",
  "접지형 3구",
  "매입형 1로",
  "매입형 2로",
  "매입형 3로",
  "방우형 1로",
  "방우형 2로",
  "단상 15A",
  "단상 20A",
  "단상 30A",
  "3상 15A",
  "3상 20A",
  "3상 30A",
  "3상 50A",
  "3상 75A",
  "3상 100A",
  "PVC 16mm",
  "PVC 22mm",
  "PVC 28mm",
  "PVC 36mm",
  "KS 2구",
  "KS 3구",
  "KS 4구",
  "슬림형 20W",
  "슬림형 40W",
  "다운라이트 10W",
  "다운라이트 15W",
  "방수형 20W",
  "방수형 40W"
];

// 자재명 기반 규격 추천
export const getSpecsByMaterialName = (materialName: string): string[] => {
  switch (materialName) {
    case "전선":
      return [
        "HIV 2.5SQ (백색)",
        "HIV 2.5SQ (흑색)",
        "HIV 2.5SQ (적색)",
        "HIV 2.5SQ (청색)",
        "HIV 1.5SQ (백색)",
        "HIV 1.5SQ (흑색)",
        "HIV 1.5SQ (적색)",
        "HIV 1.5SQ (청색)",
        "HFIX 1.5SQ",
        "HFIX 2.5SQ",
        "CV 6SQ 3C",
        "CV 10SQ 3C",
        "CV 16SQ 3C",
        "CV 25SQ 3C",
        "CV 35SQ 3C"
      ];
    case "콘센트":
      return [
        "매입형 2구",
        "매입형 3구",
        "방우형 2구",
        "방우형 3구",
        "접지형 2구",
        "접지형 3구"
      ];
    case "스위치":
      return [
        "매입형 1로",
        "매입형 2로",
        "매입형 3로",
        "방우형 1로",
        "방우형 2로"
      ];
    case "차단기":
      return [
        "단상 15A",
        "단상 20A",
        "단상 30A",
        "3상 15A",
        "3상 20A",
        "3상 30A",
        "3상 50A",
        "3상 75A",
        "3상 100A"
      ];
    case "배관":
      return [
        "PVC 16mm",
        "PVC 22mm",
        "PVC 28mm",
        "PVC 36mm"
      ];
    case "배선함":
      return [
        "KS 2구",
        "KS 3구",
        "KS 4구"
      ];
    case "LED 조명":
      return [
        "슬림형 20W",
        "슬림형 40W",
        "다운라이트 10W",
        "다운라이트 15W",
        "방수형 20W",
        "방수형 40W"
      ];
    default:
      return [];
  }
};
