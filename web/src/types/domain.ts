/**
 * 도메인 타입 정의.
 *
 * 백엔드의 DTO 와 1:1 로 맞춘다. 필드명이 어긋나면 런타임에서야 드러나므로
 * API 응답 구조를 바꿀 때 이 파일도 함께 고친다.
 */

/** 병 크기 구분. 슬롯 소모량이 다르다. */
export type VolumeType = 'SIZE_1800' | 'SIZE_720';

/** 세트 판매 유형. */
export type SetType =
  /** Type A — 관리자가 구성을 확정. 고객은 수량만 고른다. */
  | 'FIXED'
  /** Type B — 고객이 전체 상품에서 골라 슬롯을 채운다. */
  | 'CUSTOM'
  /** Type C — 관리자 고정분 + 옵션 그룹 내 고객 선택. */
  | 'HYBRID';

export interface Product {
  id: number;
  name: string;
  brand: string;
  volumeType: VolumeType;
  /** 단가(원). 금액은 소수점 없는 정수로만 다룬다. */
  unitPrice: number;
  stock: number;
  /** 판매 여부. false 면 목록에 노출하지 않는다. */
  onSale: boolean;
  /**
   * 포인트 적립 제외 대상 여부.
   * 지콘·우부스나·덴슈·미무로스기 등 관리자가 지정한 브랜드가 해당한다.
   */
  pointExcluded: boolean;
  /**
   * 이 상품을 구매할 자격으로 요구되는 포인트. 0 이면 자격 제한이 없다.
   *
   * 차감되지 않는다. 포인트를 모은 고객에게 구매 기회를 주는 장치이며,
   * 세트의 요구 포인트는 구성 상품의 이 값을 합해 구한다.
   */
  requiredPoint: number;
  /** 냉장(쿨편) 배송이 필요한 상품인지. 하나라도 포함되면 쿨편 택배비가 붙는다. */
  requiresCoolShipping: boolean;
}

/**
 * 슬롯 정책.
 *
 * 용량별 소모 슬롯 수는 관리자가 설정한다. 하드코딩하지 않는다.
 * 박스 규격이 바뀌어도 코드 수정 없이 대응하기 위한 것이다.
 */
export interface SlotPolicy {
  /** 용량 구분별 소모 슬롯 수. 예: SIZE_1800 → 2, SIZE_720 → 1 */
  slotCost: Record<VolumeType, number>;
}

/** Hybrid 세트에서 고객이 고를 수 있는 후보 묶음. */
export interface SetOptionGroup {
  id: number;
  name: string;
  /** 이 그룹에서 고객이 채울 수 있는 슬롯 수. */
  selectableSlots: number;
  /** 선택 후보 상품. */
  candidates: Product[];
}

export interface SetProduct {
  id: number;
  name: string;
  setType: SetType;
  /** 이 세트의 총 슬롯 수. 관리자가 설정한다. */
  totalSlots: number;
  /** 세트를 받기 위해 필요한 포인트. */
  requiredPoint: number;
  /** 관리자가 고정한 구성. FIXED 는 전체, HYBRID 는 일부, CUSTOM 은 빈 배열. */
  fixedItems: SetItem[];
  /** HYBRID 의 옵션 그룹. 다른 유형은 빈 배열. */
  optionGroups: SetOptionGroup[];
}

/** 세트에 담긴 상품 한 줄. */
export interface SetItem {
  product: Product;
  quantity: number;
}

/**
 * 적립 포인트의 소수점 처리 방식.
 *
 * Java 의 {@code java.math.RoundingMode} 와 이름을 맞췄다.
 * 서버와 프론트엔드가 같은 값을 산출해야 하므로 이름이 어긋나면 안 된다.
 */
export type RoundingMode =
  /** 올림 */
  | 'CEILING'
  /** 반올림 */
  | 'HALF_UP'
  /** 내림 */
  | 'FLOOR'
  /** 반내림 */
  | 'HALF_DOWN';

/** 관리자가 설정하는 포인트 정책. */
export interface PointPolicy {
  /** 적립률. 백분율 값(5 = 5%). */
  ratePercent: number;
  roundingMode: RoundingMode;
}

/** 관리자가 설정하는 부대비용 정책. */
export interface SurchargePolicy {
  packagingFee: number;
  shippingFee: number;
  coolShippingFee: number;
  /**
   * 무료 배송 기준 금액. 상품 금액 합계가 이 값 이상이면 배송비를 부과하지 않는다.
   * null 이면 기준을 쓰지 않고 항상 부과한다.
   */
  freeShippingThreshold: number | null;
}

/**
 * 가격·포인트 계산 결과.
 *
 * 화면 표시는 이 값을 쓰지만, 주문 확정 시에는 서버가 다시 계산한다.
 * 클라이언트가 보낸 금액과 포인트는 신뢰하지 않는다.
 */
export interface PriceBreakdown {
  /** 상품 단가 합계. */
  itemsTotal: number;
  packagingFee: number;
  shippingFee: number;
  /** 쿨편(냉장) 택배비. 주문당 1회만 부과한다. */
  coolShippingFee: number;
  /** itemsTotal + 각 부대비용. */
  grandTotal: number;

  /** 적립 대상 금액. 적립 제외 상품과 부대비용을 뺀 값. */
  pointEligibleAmount: number;
  /** 이번 주문으로 적립될 포인트. */
  earnedPoint: number;

  /**
   * 구매 자격으로 요구되는 포인트. 구성 상품의 요구 포인트 합.
   *
   * 이 포인트는 <b>차감되지 않는다.</b> 결제 수단이 아니라 구매 자격이며,
   * 포인트를 모은 고객에게 구매 기회를 주는 장치다.
   */
  requiredPoint: number;
  /** requiredPoint - earnedPoint. 보유 포인트와 비교해 주문 가능 여부를 판정한다. */
  netRequiredPoint: number;
}

/** 구매 자격 판정 결과. */
export interface EligibilityResult {
  /** 주문 가능 여부. netRequiredPoint <= pointBalance */
  eligible: boolean;
  /** 회원의 현재 보유 포인트. */
  pointBalance: number;
  /** 부족한 포인트. 자격을 충족하면 0. */
  shortfall: number;
}

export type UserRole = 'USER' | 'ADMIN';

export interface AuthUser {
  id: number;
  username: string;
  nickname: string;
  role: UserRole;
}
