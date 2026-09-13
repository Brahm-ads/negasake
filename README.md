# negasake

사케 커스텀 세트 주문 시스템.

고객이 슬롯 제약 안에서 직접 병을 골라 세트를 구성하고, 총액과 필요 포인트를 실시간으로 확인한다.
관리자는 상품·재고·세트 구성과 슬롯 정책을 관리한다.

요구사항 명세는 `.kiro/specs/negasake/requirements.md` 에 있다.

## 구성

```
negasake/
├── backend/    Spring Boot 3.5.6 / Java 17 / PostgreSQL
├── web/        Vite + React 19 + TypeScript + Zustand (고객 + 관리자 통합)
└── tools/      인스턴스 확보·서버 점검 스크립트
```

프론트엔드는 고객 쇼핑몰과 관리자 백오피스를 하나의 프로젝트로 두고,
관리자 화면만 지연 로딩으로 분리해 고객 접속 시 내려받지 않게 한다.

## 개발 환경

필요한 것: JDK 17, Node 20 이상, PostgreSQL 16 (또는 Docker)

### 데이터베이스

로컬에 PostgreSQL 이 없으면 컨테이너로 띄운다.

```bash
docker run -d --name negasake-db \
  -e POSTGRES_PASSWORD=negasake \
  -e POSTGRES_DB=negasake \
  -p 5432:5432 postgres:16
```

개발에도 PostgreSQL 을 쓴다. H2 로 개발하면 방언 차이(네이티브 쿼리, 시퀀스, 타입 매핑)
때문에 운영에서만 드러나는 문제가 생긴다.

### 백엔드

```bash
cd backend
./gradlew bootRun
```

http://localhost:8080 에서 동작한다. API 문서는 http://localhost:8080/swagger-ui.html

### 프론트엔드

```bash
cd web
npm install
npm run dev
```

http://localhost:5173 에서 동작한다. `/api` 요청은 Vite 프록시가 백엔드로 넘기므로
개발 중에는 CORS 를 신경 쓰지 않아도 된다.

```bash
npm run typecheck   # 타입 검사만
npm run build       # 타입 검사 + 프로덕션 빌드
```

## 배포

| 대상 | 위치 |
|---|---|
| 프론트엔드 | Vercel 또는 Cloudflare Pages (Github 연동 자동 빌드) |
| 백엔드 / DB | Oracle Cloud A1 (`129.225.138.235`, 1 OCPU / 6GB, Ubuntu 24.04 aarch64) |

도메인은 메인을 프론트엔드에, `api` 서브도메인을 백엔드로 라우팅한다.

### Oracle Cloud Always Free 한도 주의

2026년 6월 15일부터 ARM 한도가 4 OCPU / 24GB → **2 OCPU / 12GB** 로 축소되었다.
현재 테넌시는 한도를 모두 쓰고 있다.

```
lottostats  1 OCPU / 6 GB
negasake    1 OCPU / 6 GB
남은 용량    0
```

인스턴스를 추가하거나 스펙을 올리면 과금된다.

## 서버 접속

```powershell
ssh -i "$env:USERPROFILE\.ssh\oci_negasake" ubuntu@129.225.138.235
```

상태 점검:

```powershell
Get-Content tools\server-check.sh -Raw | ssh -i "$env:USERPROFILE\.ssh\oci_negasake" ubuntu@129.225.138.235 "bash -s"
```
