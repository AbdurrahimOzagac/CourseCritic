/**
 * Worker belleğinde kısa süreli önbellek (her Worker örneğinin kendi kopyası). Sık okunan, nadiren değişen ve büyük
 * tablo taraması gerektiren sonuçlar için: D1'de okunan her satır kotadan düşer ve tekrar eden isteklerle kötüye
 * kullanılabilir. Değişiklik en geç `ttlMs` sonra görünür; aynı örnekte `forget` ile hemen.
 */
const entries = new Map<string, { at: number; value: Promise<unknown> }>();

export function memo<T>(
	key: string,
	ttlMs: number,
	load: () => Promise<T>,
	now = Date.now()
): Promise<T> {
	const hit = entries.get(key);
	if (hit && now - hit.at < ttlMs) return hit.value as Promise<T>;
	const value = load();
	entries.set(key, { at: now, value });
	// Hata önbellekte kalmasın
	value.catch(() => entries.get(key)?.value === value && entries.delete(key));
	return value;
}

/** `prefix` ile başlayan kayıtları siler (ör. bir üniversitenin bölüm listesi değişince) */
export function forget(prefix: string) {
	for (const k of entries.keys()) if (k.startsWith(prefix)) entries.delete(k);
}
