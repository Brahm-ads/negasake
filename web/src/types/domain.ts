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
  /** 단가(원). 소수점 없는 정수로 다룬다. */
  unitPrice: number;
  stock: number;
  /** 판매 여부. false 면 목록에 노출하지 않는다. */
  onSale: boolean;
  /**
   * 포인트 적립 제외 대상 여부.
   * 지콘·우부스나·덴슈·미무로스기 등 관리자가 지정한 브랜드가 해당한다.
   */
  pointExcluded: boolean;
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
 * 가격·포인트 계산 결과.
 *
 * 화면 표시는 이 값을 쓰지만, 주문 확정 시에는 서버가 다시 계산한다.
 * 클라이언트가 보낸 금액을 신뢰하지 않는다.
 */
export interface PriceBreakdown {
  /** 상품 단가 합계. */
  itemsTotal: number;
  packagingFee: number;
  shippingFee: number;
  /** 쿨편(냉장) 택배비. */
  coolShippingFee: number;
  /** itemsTotal + 각 부대비용. */
  grandTotal: number;
  /** 적립 대상 금액. 적립 제외 상품과 부대비용을 뺀 값. */
  pointEligibleAmount: number;
  /** 적립 예정 포인트. */
  earnedPoint: number;
  /** 세트의 요구 포인트. */
  requiredPoint: number;
  /** requiredPoint - earnedPoint. 0 이하면 추가로 필요한 포인트가 없다. */
  netRequiredPoint: number;
}

export type UserRole = 'USER' | 'ADMIN';

export interface AuthUser {
  id: number;
  username: string;
  nickname: string;
  role: UserRole;
}
