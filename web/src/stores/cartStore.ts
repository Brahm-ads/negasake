import { create } from 'zustand';

import { calculateEarnedPoint } from '@/lib/rounding';
import type {
  EligibilityResult,
  PointPolicy,
  PriceBreakdown,
  Product,
  SetItem,
  SetProduct,
  SlotPolicy,
  SurchargePolicy,
} from '@/types/domain';

/*
 * ===========================================================================
 * 세트 구성 스토어
 *
 * Java 로 치면 요청 범위를 넘어 살아 있는 싱글턴 @Service 하나다.
 *
 *   @Service
 *   public class CartService {
 *       private List<SetItem> items;          →  state 의 필드
 *       public void add(Product p) { ... }    →  set(...) 을 호출하는 함수
 *       public int usedSlots() { ... }        →  get() 으로 현재 상태를 읽는 함수
 *   }
 *
 * 다른 점은 하나다. 상태를 제자리에서 바꾸지 않고 새 값으로 대입한다.
 *   (X) items.push(product)
 *   (O) set({ items: [...get().items, product] })
 * React 가 "바뀌었다"를 참조 비교로 판단하기 때문이다. 제자리에서 바꾸면
 * 값은 변했는데 화면이 갱신되지 않는다.
 * ===========================================================================
 */

interface CartState {
  // ---- 상태 ----
  /** 현재 구성 중인 세트. 선택 전에는 null. */
  setProduct: SetProduct | null;
  /** 관리자가 설정한 슬롯 정책. 서버에서 받아 채운다. */
  slotPolicy: SlotPolicy | null;
  /** 고객이 담은 상품. 관리자 고정분은 포함하지 않는다. */
  items: SetItem[];

  // ---- 동작 ----
  /** 세트와 슬롯 정책을 적재하고 담긴 목록을 초기화한다. */
  init: (setProduct: SetProduct, slotPolicy: SlotPolicy) => void;
  /** 상품을 담는다. 슬롯이 부족하면 담지 않고 사유를 반환한다. */
  add: (product: Product) => { ok: true } | { ok: false; reason: string };
  /** 상품 한 개를 제거한다. */
  remove: (productId: number) => void;
  clear: () => void;

  // ---- 파생 값 ----
  /** 관리자 고정분이 소모하는 슬롯 수. */
  fixedSlots: () => number;
  /** 고객이 담은 상품이 소모하는 슬롯 수. */
  usedSlots: () => number;
  /** 고객이 채울 수 있는 전체 슬롯 수(총 슬롯 - 고정분). */
  capacitySlots: () => number;
  /** 남은 슬롯 수. */
  remainingSlots: () => number;
  /** 슬롯이 정확히 다 채워졌는지. 주문 가능 조건. */
  isComplete: () => boolean;
}

/** 상품 하나가 소모하는 슬롯 수. 정책이 없으면 계산할 수 없으므로 0 을 반환한다. */
function slotCostOf(product: Product, policy: SlotPolicy | null): number {
  if (!policy) return 0;
  return policy.slotCost[product.volumeType] ?? 0;
}

/** 목록 전체의 소모 슬롯 합계. */
function totalSlotCost(items: SetItem[], policy: SlotPolicy | null): number {
  return items.reduce(
    (sum, item) => sum + slotCostOf(item.product, policy) * item.quantity,
    0,
  );
}

export const useCartStore = create<CartState>((set, get) => ({
  setProduct: null,
  slotPolicy: null,
  items: [],

  init: (setProduct, slotPolicy) => set({ setProduct, slotPolicy, items: [] }),

  add: (product) => {
    const { items, slotPolicy, setProduct } = get();

    if (!setProduct || !slotPolicy) {
      return { ok: false, reason: '세트 정보를 불러오지 못했습니다.' };
    }
    if (product.stock <= 0) {
      return { ok: false, reason: '품절된 상품입니다.' };
    }

    const cost = slotCostOf(product, slotPolicy);
    if (cost <= 0) {
      return { ok: false, reason: '이 상품의 슬롯 정책이 설정되지 않았습니다.' };
    }

    // 슬롯 초과 검증. 백엔드에서도 같은 검증을 한다.
    // 화면 검증만 두면 API 를 직접 호출해 우회할 수 있다.
    if (cost > get().remainingSlots()) {
      return {
        ok: false,
        reason: `남은 슬롯이 ${get().remainingSlots()}칸입니다. 이 상품은 ${cost}칸이 필요합니다.`,
      };
    }

    // 이미 담은 상품이면 수량만 늘린다.
    const existing = items.find((i) => i.product.id === product.id);
    if (existing) {
      if (existing.quantity + 1 > product.stock) {
        return { ok: false, reason: `재고가 ${product.stock}개 남았습니다.` };
      }
      set({
        items: items.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i,
        ),
      });
    } else {
      set({ items: [...items, { product, quantity: 1 }] });
    }
    return { ok: true };
  },

  remove: (productId) => {
    const { items } = get();
    const existing = items.find((i) => i.product.id === productId);
    if (!existing) return;

    if (existing.quantity > 1) {
      set({
        items: items.map((i) =>
          i.product.id === productId ? { ...i, quantity: i.quantity - 1 } : i,
        ),
      });
    } else {
      set({ items: items.filter((i) => i.product.id !== productId) });
    }
  },

  clear: () => set({ items: [] }),

  fixedSlots: () => {
    const { setProduct, slotPolicy } = get();
    if (!setProduct) return 0;
    return totalSlotCost(setProduct.fixedItems, slotPolicy);
  },

  usedSlots: () => totalSlotCost(get().items, get().slotPolicy),

  capacitySlots: () => {
    const { setProduct } = get();
    if (!setProduct) return 0;
    // 고정분이 총 슬롯을 넘는 잘못된 세트가 저장될 수 있으므로 음수를 막는다.
    return Math.max(0, setProduct.totalSlots - get().fixedSlots());
  },

  remainingSlots: () => Math.max(0, get().capacitySlots() - get().usedSlots()),

  isComplete: () => {
    const capacity = get().capacitySlots();
    // 슬롯이 0인 세트(FIXED)는 담을 것이 없으므로 항상 완성으로 본다.
    if (capacity === 0) return true;
    return get().usedSlots() === capacity;
  },
}));

/**
 * 표시용 가격·포인트 계산.
 *
 * <p>스토어 밖의 순수 함수로 둔 이유는 두 가지다. 부대비용과 적립 정책은 서버 설정값이라
 * 스토어가 가질 상태가 아니고, 순수 함수라 테스트하기 쉽다.</p>
 *
 * <p>이 값은 <b>화면 표시 전용</b>이다. 주문 확정 시에는 서버가 다시 계산하며,
 * 클라이언트가 보낸 금액과 포인트는 신뢰하지 않는다.</p>
 */
export function calculatePrice(params: {
  items: SetItem[];
  fixedItems: SetItem[];
  surcharge: SurchargePolicy;
  pointPolicy: PointPolicy;
  /** 구성에 쿨편 대상 상품이 포함되는지. 상품 속성으로 판정한다. */
  needsCoolShipping: boolean;
}): PriceBreakdown {
  const all = [...params.fixedItems, ...params.items];

  const itemsTotal = all.reduce(
    (sum, i) => sum + i.product.unitPrice * i.quantity,
    0,
  );

  // 무료 배송 기준을 넘으면 배송비를 부과하지 않는다.
  // threshold 가 null 이면 기준을 쓰지 않고 항상 부과한다.
  const { freeShippingThreshold } = params.surcharge;
  const shippingFee =
    freeShippingThreshold !== null && itemsTotal >= freeShippingThreshold
      ? 0
      : params.surcharge.shippingFee;

  // 쿨편은 상품 수와 무관하게 주문당 1회만 부과한다.
  const coolShippingFee = params.needsCoolShipping
    ? params.surcharge.coolShippingFee
    : 0;

  const grandTotal =
    itemsTotal + params.surcharge.packagingFee + shippingFee + coolShippingFee;

  // 적립 제외 상품은 적립 대상 금액에서 뺀다.
  // 부대비용은 애초에 포함하지 않는다(상품 금액 기준 적립).
  const pointEligibleAmount = all
    .filter((i) => !i.product.pointExcluded)
    .reduce((sum, i) => sum + i.product.unitPrice * i.quantity, 0);

  const earnedPoint = calculateEarnedPoint(
    pointEligibleAmount,
    params.pointPolicy.ratePercent,
    params.pointPolicy.roundingMode,
  );

  // 요구 포인트는 구성 상품의 요구 포인트 합이다(수량 반영).
  // 이 포인트는 차감되지 않는다. 구매 자격 판정에만 쓰인다.
  const requiredPoint = all.reduce(
    (sum, i) => sum + i.product.requiredPoint * i.quantity,
    0,
  );

  return {
    itemsTotal,
    packagingFee: params.surcharge.packagingFee,
    shippingFee,
    coolShippingFee,
    grandTotal,
    pointEligibleAmount,
    earnedPoint,
    requiredPoint,
    netRequiredPoint: requiredPoint - earnedPoint,
  };
}

/**
 * 구매 자격 판정.
 *
 * <p>포인트는 결제 수단이 아니라 자격이다. 요구 포인트에서 이번 주문의 적립 포인트를 뺀
 * 값이 보유 포인트 이하이면 주문할 수 있고, 주문해도 포인트는 차감되지 않는다.</p>
 *
 * <pre>
 *   보유 200P, 요구 250P, 적립 50P
 *   → 실제 필요 250 - 50 = 200P ≤ 보유 200P  → 주문 가능
 * </pre>
 *
 * <p>이 판정은 화면 안내용이다. 서버가 주문 확정 시 다시 판정한다.</p>
 */
export function checkEligibility(
  price: PriceBreakdown,
  pointBalance: number,
): EligibilityResult {
  const shortfall = Math.max(0, price.netRequiredPoint - pointBalance);
  return {
    eligible: shortfall === 0,
    pointBalance,
    shortfall,
  };
}
