// عامل خدمة مِشكاة: لا يخزّن الصفحات ولا البيانات، فقط يمكّن التثبيت على الشاشة الرئيسية.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
