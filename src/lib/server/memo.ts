/**
 * Worker belleğinde kısa süreli önbellek (her Worker örneğinin kendi kopyası). Sık okunan, nadiren değişen ve büyük
 * tablo taraması gerektiren sonuçlar için: D1'de okunan her satır kotadan düşer ve tekrar eden isteklerle kötüye
 * kullanılabilir. Değişiklik en geç `ttlMs` sonra görünür; aynı örnekte `forget` ile hemen.
 */
const entries = new Map<string, { at: number; ttl: number; value: Promise<unknown> }>();

export function memo<T>(
	key: string,
	ttlMs: number,
	load: () => Promise<T>,
	now = Date.now()
): Promise<T> {
	const hit = entries.get(key);
	if (hit && now - hit.at < ttlMs) return hit.value as Promise<T>;
	// Süresi dolmuş kayıtlar (ör. eski katalog sürümleri) bellekte birikmesin
	for (const [k, e] of entries) if (now - e.at >= e.ttl) entries.delete(k);
	const value = load();
	entries.set(key, { at: now, ttl: ttlMs, value });
	// Hata önbellekte kalmasın
	value.catch(() => entries.get(key)?.value === value && entries.delete(key));
	return value;
}

/** `prefix` ile başlayan kayıtları siler */
export function forget(prefix: string) {
	for (const k of entries.keys()) if (k.startsWith(prefix)) entries.delete(k);
}

/** Cloudflare'in veri merkezi önbelleği (Cache API). Testlerde ve Node'da yoktur. */
function edgeCache(): Cache | null {
	return typeof caches !== 'undefined' && 'default' in caches
		? (caches as unknown as { default: Cache }).default
		: null;
}

/**
 * `memo` + Cloudflare veri merkezi önbelleği: aynı veri merkezindeki tüm Worker örnekleri sonucu paylaşır, D1'e her
 * yeni örnekte değil veri merkezi başına bir kez gidilir. Sonuç JSON olmalı. Anahtar değişen veriyi kapsamalı
 * (ör. katalog sürümü); önbellekten silme yoktur, kayıt `ttlSeconds` sonra düşer.
 */
export function shared<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T> {
	return memo(key, ttlSeconds * 1000, async () => {
		const cache = edgeCache();
		// Önbellek anahtarı bir adres olmalı; dışarıdan erişilemez, sadece bu Worker'ın önbelleğinde durur
		const request = new Request(`https://cache.derssec.internal/${encodeURIComponent(key)}`);
		if (cache) {
			try {
				const hit = await cache.match(request);
				if (hit) return (await hit.json()) as T;
			} catch {
				// Önbellek okunamazsa veritabanından okunur
			}
		}
		const value = await load();
		if (cache) {
			try {
				await cache.put(
					request,
					new Response(JSON.stringify(value), {
						headers: {
							'Content-Type': 'application/json',
							'Cache-Control': `public, max-age=${ttlSeconds}`
						}
					})
				);
			} catch {
				// Önbelleğe yazılamazsa sonuç yine döner
			}
		}
		return value;
	});
}
