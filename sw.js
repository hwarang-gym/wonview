const CACHE_NAME = "naejasan-cache-v1";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.png"
];

// 설치 시 앱 기본 뼈대 파일 캐싱
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

// 활성화 시 이전 버전 캐시 자동 정리
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// 실시간 시세 API는 항상 네트워크 우선, 앱 뼈대는 오프라인 폴백 지원
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // 외부 API(업비트, 클라우드플레어 워커, 프록시, 환율, 트레이딩뷰)는 캐시하지 않고 바로 네트워크 호출
  if (url.origin !== self.location.origin) {
    event.respondWith(fetch(req));
    return;
  }

  // 내부 앱 파일은 최신 버전 우선 조회 후, 오프라인일 때만 캐시 반환
  event.respondWith(
    fetch(req)
      .then((res) => {
        const resClone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match("./index.html")))
  );
});
