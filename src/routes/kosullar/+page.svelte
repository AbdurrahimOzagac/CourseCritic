<script lang="ts">
	import { enhance } from '$app/forms';
	import { TERMS_DATE, TERMS_VERSION } from '#lib/constants.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const date = $derived(
		new Date(TERMS_DATE + 'T12:00:00Z').toLocaleDateString(
			getLocale() === 'en' ? 'en-GB' : 'tr-TR',
			{
				day: 'numeric',
				month: 'long',
				year: 'numeric'
			}
		)
	);
</script>

<svelte:head><title>{m.nav_terms()} · {m.site_name()}</title></svelte:head>

<!--
	Metin değişirse TERMS_VERSION ve TERMS_DATE (src/lib/constants.ts) güncellenir; giriş yapmış kullanıcılar yeni
	sürümü kabul etmeden katkıda bulunamaz. "Kullanmaya devam etmek kabul sayılır" gibi tek taraflı değişiklik hükmü
	yazılmaz (TBK 24). Yetkili mahkeme maddesi de yazılmaz (HMK 17: tacir olmayanlarla yetki sözleşmesi yapılamaz).
-->
<article class="prose-page">
	<h1>{m.nav_terms()}</h1>
	<p class="text-sm text-slate-500">{m.terms_effective({ date, version: TERMS_VERSION })}</p>

	{#if getLocale() === 'en'}
		<h2>1. About the site</h2>
		<p>
			{m.site_name()} ("the site") is an independent, free and non-commercial platform where students
			share their experiences of university courses. It is run by a private individual. The site is not
			affiliated with, endorsed by or acting on behalf of any university, the Council of Higher Education
			(YÖK) or any public body. Names of universities, faculties, departments and courses are used only
			to identify them.
		</p>
		<p>
			These terms apply to everyone who uses the site. When you sign in you confirm that you have
			read and accepted them and the privacy notice.
		</p>

		<h2>2. The service</h2>
		<p>
			The site is provided free of charge, "as is" and "as available". It may contain errors, be
			interrupted, change, or be discontinued at any time without notice. There is no guarantee that
			it will be available for any particular period or that content will be kept.
		</p>

		<h2>3. Content is opinion, not fact</h2>
		<ul>
			<li>
				Reviews are the personal opinions and experiences of the students who wrote them. The site
				does not adopt, verify or guarantee them.
			</li>
			<li>
				Course, instructor and department information was compiled from public sources or added by
				users. It is not official and may be incomplete, out of date or wrong. Your university's own
				sources are authoritative.
			</li>
			<li>Do not base decisions such as choosing a course or an instructor on this site alone.</li>
		</ul>

		<h2>4. Your account</h2>
		<ul>
			<li>
				Sign in only with your own university student e-mail address. One person, one account.
			</li>
			<li>
				Do not share your sign-in code or session. You are responsible for what is done from your
				account.
			</li>
			<li>Do not use the site on behalf of someone else or through automated tools.</li>
		</ul>

		<h2>5. Your reviews and your responsibility</h2>
		<p>By posting content you confirm that:</p>
		<ul>
			<li>you actually took the course, and the review reflects your own honest experience;</li>
			<li>
				you are solely responsible, under civil and criminal law, for what you write. Your name not
				being shown on the site does not remove this responsibility.
			</li>
		</ul>
		<p>The following are not allowed:</p>
		<ul>
			<li>insults, profanity, threats, humiliation or harassment;</li>
			<li>
				untrue factual allegations about a person, for example accusing someone of a crime or of
				misconduct;
			</li>
			<li>
				anyone's private life, appearance, health, beliefs or personal information (phone number,
				address, social media accounts and similar), including the instructor's;
			</li>
			<li>hate speech or discrimination;</li>
			<li>
				exam questions, answer keys, or course materials and other content protected by copyright;
			</li>
			<li>
				advertising, spam, fake or coordinated reviews, or reviews about a course you did not take;
			</li>
			<li>attempts to disrupt the site, bypass its limits or collect its content in bulk.</li>
		</ul>
		<p>
			Criticise the course and the teaching, not the person. Instructors at state universities are
			public officials. Under Turkish law an insult against a public official because of their
			duties carries a heavier penalty and is prosecuted even without a complaint.
		</p>

		<h2>6. Moderation</h2>
		<p>
			The site is not obliged to check content before it is published. It may review content at any
			time. It may hide or remove content, and suspend, close or permanently ban an account, if it
			considers that the content or account breaks these terms or the law. Content may also be
			hidden automatically after reports from other students. If the site does not remove a piece of
			content, that does not mean it approves of it.
		</p>

		<h2>7. Reporting content and removal requests</h2>
		<p>
			Signed-in students can report a review with the "Report" button. Anyone who believes that
			content violates their rights, including instructors, can send a request without signing in
			through the <a href="/geribildirim">feedback</a> page or the contact address below. Include:
		</p>
		<ul>
			<li>the link to the content;</li>
			<li>why you think it is unlawful;</li>
			<li>your name and, if you are not the person concerned, your connection to them.</li>
		</ul>
		<p>
			Requests are reviewed as soon as possible. The content may be taken down while the request is
			being reviewed. Negative but lawful criticism of a course or of the teaching is not removed
			only because someone asked. Decisions of courts and competent authorities are always complied
			with.
		</p>

		<h2>8. Anonymity and authorities</h2>
		<p>
			The site does not show who wrote a review and does not store e-mail addresses (see the privacy
			notice). Where the law requires it, the site shares the limited information it holds with
			competent authorities.
		</p>

		<h2>9. Rights in your content</h2>
		<p>
			You keep the rights in what you write. By posting it you give the site a free, worldwide,
			non-exclusive permission to store, publish and display it on the site and to format it for
			display. This permission ends when you delete the content or your account, apart from copies
			that are deleted from backups within a reasonable time.
		</p>

		<h2>10. Limitation of liability</h2>
		<p>
			To the fullest extent permitted by law, the site and the person who runs it are not liable for
			content posted by users, for its accuracy, for decisions made on the basis of the site, or for
			interruptions, errors, loss of data or indirect damage. This limitation does not apply to
			damage caused intentionally or by gross negligence, or to any liability that cannot be limited
			by law.
		</p>

		<h2>11. Claims caused by your content</h2>
		<p>
			If a claim is brought against the site or the person who runs it because of content you posted
			in breach of these terms or of the law, you are responsible, in proportion to your fault, for
			the resulting damage and reasonable costs, including legal fees. The site may claim them back
			from you.
		</p>

		<h2>12. Leaving the site</h2>
		<p>
			You can delete your reviews or your whole account at any time from "My account". If an account
			is banned, a one-way digest of its e-mail address is kept so that the ban can be enforced.
		</p>

		<h2>13. Changes to these terms</h2>
		<p>
			If these terms change, the new version is published here with its date. Signed-in users are
			asked to accept the new version before they can contribute again. If you do not accept it, you
			can delete your account; until then, the version you accepted continues to apply to you.
		</p>

		<h2>14. Applicable law</h2>
		<p>
			These terms are governed by the law of the Republic of Türkiye. If any provision is invalid,
			the others remain in force. The Turkish version prevails over this translation.
		</p>
	{:else}
		<h2>1. Site hakkında</h2>
		<p>
			{m.site_name()} ("site"), öğrencilerin üniversite dersleriyle ilgili deneyimlerini paylaştığı, bağımsız,
			ücretsiz ve ticari olmayan bir platformdur ve bir gerçek kişi tarafından işletilir. Site hiçbir
			üniversiteyle, Yükseköğretim Kurulu (YÖK) ya da başka bir kamu kurumuyla bağlantılı değildir; onların
			adına hareket etmez ve onlar tarafından onaylanmamıştır. Üniversite, fakülte, bölüm ve ders adları
			yalnızca tanımlama amacıyla kullanılır.
		</p>
		<p>
			Bu koşullar siteyi kullanan herkes için geçerlidir. Giriş yaparken bu koşulları ve gizlilik
			bildirimini okuyup kabul ettiğini onaylarsın.
		</p>

		<h2>2. Hizmetin niteliği</h2>
		<p>
			Site ücretsizdir ve "olduğu gibi" ve "mevcut olduğu sürece" sunulur. Hata içerebilir,
			kesintiye uğrayabilir; önceden haber verilmeksizin değiştirilebilir ya da kapatılabilir.
			Belirli bir süre boyunca erişilebilir olacağı ya da içeriklerin saklanacağı garanti edilmez.
		</p>

		<h2>3. İçerik görüş bildirir, kesin bilgi değildir</h2>
		<ul>
			<li>
				Değerlendirmeler, onları yazan öğrencilerin kişisel görüş ve deneyimleridir. Site bunları
				benimsemez, doğrulamaz ve doğruluğunu garanti etmez.
			</li>
			<li>
				Ders, hoca ve bölüm bilgileri herkese açık kaynaklardan derlenmiş ya da kullanıcılar
				tarafından eklenmiştir. Resmi değildir; eksik, eski ya da hatalı olabilir. Resmi bilgi için
				üniversitenin kendi kaynakları esas alınır.
			</li>
			<li>Ders ya da hoca seçimi gibi kararlarını yalnızca bu siteye dayandırma.</li>
		</ul>

		<h2>4. Hesabın</h2>
		<ul>
			<li>
				Sadece kendi üniversite öğrenci e-posta adresinle giriş yap. Her kişinin bir hesabı olur.
			</li>
			<li>
				Giriş kodunu ya da oturumunu kimseyle paylaşma. Hesabından yapılan işlemlerden sen
				sorumlusun.
			</li>
			<li>Siteyi başkası adına ya da otomatik araçlarla kullanma.</li>
		</ul>

		<h2>5. Değerlendirmelerin ve sorumluluğun</h2>
		<p>İçerik gönderdiğinde şunları beyan etmiş olursun:</p>
		<ul>
			<li>dersi gerçekten aldın ve değerlendirmen kendi dürüst deneyimini yansıtıyor;</li>
			<li>
				yazdıklarından doğan hukuki ve cezai sorumluluk yalnızca sana aittir. Sitede adının
				görünmemesi bu sorumluluğu ortadan kaldırmaz.
			</li>
		</ul>
		<p>Şunlar yasaktır:</p>
		<ul>
			<li>hakaret, küfür, tehdit, aşağılama ya da taciz;</li>
			<li>
				bir kişi hakkında gerçeğe aykırı olgu iddiaları (ör. birini suç ya da usulsüzlükle itham
				etmek);
			</li>
			<li>
				hocanın ya da başka birinin özel hayatı, görünüşü, sağlığı, inançları ya da kişisel
				bilgileri (telefon, adres, sosyal medya hesapları vb.);
			</li>
			<li>nefret söylemi ya da ayrımcılık;</li>
			<li>
				sınav soruları, cevap anahtarları, ders materyalleri ve telif hakkıyla korunan diğer
				içerikler;
			</li>
			<li>
				reklam, spam, sahte ya da toplu değerlendirme, almadığın bir ders hakkında değerlendirme;
			</li>
			<li>
				siteyi bozmaya, sınırlarını aşmaya ya da içeriğini toplu olarak çekmeye yönelik girişimler.
			</li>
		</ul>
		<p>
			Kişiyi değil, dersi ve anlatımı eleştir. Devlet üniversitelerindeki öğretim elemanları kamu
			görevlisidir. Kamu görevlisine görevinden dolayı hakaret, Türk Ceza Kanunu'na göre daha ağır
			cezalandırılır ve şikâyet aranmaksızın soruşturulur.
		</p>

		<h2>6. Denetim</h2>
		<p>
			Site, içerikleri yayımlanmadan önce kontrol etmekle yükümlü değildir; ama istediği zaman
			inceleyebilir. Bu koşullara ya da hukuka aykırı gördüğü içeriği gizleyebilir veya
			kaldırabilir; ilgili hesabı askıya alabilir, kapatabilir ya da kalıcı olarak uzaklaştırabilir.
			İçerikler, diğer öğrencilerin bildirimleriyle otomatik olarak da gizlenebilir. Sitenin bir
			içeriği kaldırmamış olması, o içeriği onayladığı anlamına gelmez.
		</p>

		<h2>7. İçerik bildirimi ve kaldırma talepleri</h2>
		<p>
			Giriş yapmış öğrenciler bir değerlendirmeyi "Bildir" düğmesiyle bildirebilir. Bir içeriğin
			haklarını ihlal ettiğini düşünen herkes (hocalar dahil), giriş yapmadan,
			<a href="/geribildirim">geri bildirim</a> sayfasından ya da aşağıdaki iletişim adresinden başvurabilir.
			Başvuruda şunlar bulunmalıdır:
		</p>
		<ul>
			<li>içeriğin bağlantısı;</li>
			<li>içeriğin neden hukuka aykırı olduğu;</li>
			<li>adın ve, ilgili kişi sen değilsen, onunla bağın.</li>
		</ul>
		<p>
			Başvurular en kısa sürede incelenir; inceleme süresince içerik yayından kaldırılabilir. Bir
			dersin ya da anlatımın olumsuz ama hukuka uygun eleştirisi yalnızca talep edildiği için
			kaldırılmaz. Mahkeme ve yetkili merci kararlarına her durumda uyulur.
		</p>

		<h2>8. Anonimlik ve yetkili merciler</h2>
		<p>
			Site değerlendirmeyi kimin yazdığını göstermez ve e-posta adreslerini saklamaz (bkz. gizlilik
			bildirimi). Yasal bir zorunluluk olduğunda elindeki sınırlı bilgiyi yetkili mercilerle
			paylaşır.
		</p>

		<h2>9. İçeriğin üzerindeki haklar</h2>
		<p>
			Yazdıklarının hakları sende kalır. İçerik gönderdiğinde, siteye bu içeriği sitede saklamak,
			yayımlamak, göstermek ve gösterim için biçimlendirmek üzere ücretsiz, dünya çapında ve
			münhasır olmayan bir kullanım izni verirsin. Bu izin, içeriği ya da hesabını sildiğinde sona
			erer (yedeklerden makul sürede silinen kopyalar hariç).
		</p>

		<h2>10. Sorumluluğun sınırlandırılması</h2>
		<p>
			Hukukun izin verdiği en geniş ölçüde, site ve siteyi işleten kişi; kullanıcıların gönderdiği
			içeriklerden, bunların doğruluğundan, siteye dayanılarak verilen kararlardan ve kesinti, hata,
			veri kaybı ya da dolaylı zararlardan sorumlu değildir. Bu sınırlama kast ya da ağır ihmalle
			verilen zararlarda ve kanunen sınırlanamayan sorumluluklarda uygulanmaz.
		</p>

		<h2>11. İçeriğinden doğan talepler</h2>
		<p>
			Bu koşullara ya da hukuka aykırı olarak gönderdiğin bir içerik nedeniyle siteye ya da siteyi
			işleten kişiye karşı bir talep ileri sürülürse, bundan doğan zarar ve makul masraflardan
			(avukatlık ücretleri dahil) kusurun oranında sen sorumlu olursun; site bunları sana rücu
			edebilir.
		</p>

		<h2>12. Siteden ayrılma</h2>
		<p>
			Değerlendirmelerini ya da tüm hesabını istediğin zaman "Hesabım" sayfasından silebilirsin. Bir
			hesap uzaklaştırılırsa, uzaklaştırmanın uygulanabilmesi için e-posta adresinin tek yönlü özeti
			saklanır.
		</p>

		<h2>13. Koşullardaki değişiklikler</h2>
		<p>
			Koşullar değişirse yeni sürüm tarihiyle burada yayımlanır. Giriş yapmış kullanıcılardan,
			yeniden katkıda bulunmadan önce yeni sürümü kabul etmeleri istenir. Kabul etmezsen hesabını
			silebilirsin; o zamana kadar kabul ettiğin sürüm senin için geçerli olmaya devam eder.
		</p>

		<h2>14. Uygulanacak hukuk</h2>
		<p>
			Bu koşullara Türkiye Cumhuriyeti hukuku uygulanır. Bir hükmün geçersiz olması diğer hükümleri
			etkilemez. Çeviriyle çelişki olursa Türkçe metin esas alınır.
		</p>
	{/if}

	<h2>{m.contact()}</h2>
	<p>
		<a href="/geribildirim">{m.nav_feedback()}</a>{#if data.contact}
			· <a href="mailto:{data.contact}">{data.contact}</a>{/if}
	</p>

	{#if data.mustAccept}
		<form
			id="kabul"
			method="POST"
			action="?/accept"
			use:enhance
			class="mt-8 rounded border border-brand-200 bg-brand-50 p-4"
		>
			<input type="hidden" name="r" value={data.r} />
			<p class="mb-3 text-sm text-brand-900">{m.terms_accept_intro()}</p>
			<button class="btn btn-primary">{m.terms_accept_button()}</button>
		</form>
	{/if}
</article>
