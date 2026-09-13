package kr.negasake;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * negasake — 사케 커스텀 세트 주문 시스템.
 *
 * <p>고객은 세트를 구매하거나 슬롯 제약 안에서 직접 병을 골라 세트를 구성하고,
 * 관리자는 상품·재고·세트 구성과 슬롯 정책을 관리한다.</p>
 */
@SpringBootApplication
public class NegasakeApplication {

    public static void main(String[] args) {
        SpringApplication.run(NegasakeApplication.class, args);
    }
}
