<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale } from '#lib/paraglide/runtime.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{m.nav_privacy()} · {m.site_name()}</title></svelte:head>

<article class="prose-page">
	<h1>{m.nav_privacy()}</h1>
	{#if getLocale() === 'en'}
		<h2>What we store</h2>
		<ul>
			<li>
				<strong>Not your e-mail address.</strong> When you sign in, your address is used once to send
				the code and then discarded. We only store a keyed one-way hash (HMAC) of it. This lets us recognise
				the same account and enforce bans, but the address cannot be read back from the database.
			</li>
			<li>Your reviews, linked to that anonymous account.</li>
			<li>
				A session cookie that keeps you signed in. Your language choice is stored in a cookie too.
			</li>
			<li>
				Dates are stored only to the day, and records are not kept in the order they were created,
				so your account and reviews cannot be matched to the time your sign-in e-mail was sent.
			</li>
			<li>We do not log IP addresses and do not use analytics or advertising trackers.</li>
		</ul>
		<h2>What others see</h2>
		<p>
			Reviews are shown with the course, instructor and term only; no name, e-mail or other author
			detail is shown. Instructor names are shown because they teach the course. There is no overall
			instructor score or ranking; instructor criteria are only summarised on each course's page,
			from that course's reviews.
		</p>
		<h2>Third parties</h2>
		<p>
			The site runs on Cloudflare. Sign-in codes are sent through an e-mail provider (Resend, or
			Brevo when Resend is unavailable), which processes your address to deliver the message. These
			providers may process data on servers outside Türkiye, for example in the United States or the
			European Union.
		</p>
		<p>
			Messages sent through the <a href="/geribildirim">feedback</a> page are e-mailed to the administrator
			through the same provider and are not stored on the site. If you add your e-mail address for a reply,
			it is only included in that e-mail.
		</p>
		<h2>Your rights</h2>
		<p>
			You can edit or delete your reviews, and delete your account with all of its content, from the
			"My account" page.
		</p>
		<p>
			Your reports are never linked to your account: each is stored under a key that cannot be
			traced back to you. They keep counting after you delete your account, so that deleting and
			re-creating an account cannot be used to report the same review again.
		</p>
	{:else}
		<h2>Ne saklıyoruz?</h2>
		<ul>
			<li>
				<strong>E-posta adresini saklamıyoruz.</strong> Giriş yaparken adresin sadece kodu göndermek için
				bir kez kullanılır. Veritabanında yalnızca adresin gizli anahtarla alınmış tek yönlü özeti (HMAC)
				tutulur. Bu sayede aynı hesabı tanıyabilir ve banları uygulayabiliriz, ama adres veritabanından
				geri okunamaz.
			</li>
			<li>Bu anonim hesaba bağlı değerlendirmelerin.</li>
			<li>Seni içeride tutan bir oturum çerezi. Dil tercihin de bir çerezde saklanır.</li>
			<li>
				Tarihler sadece gün olarak saklanır ve kayıtlar oluşturulma sırasıyla tutulmaz; böylece
				hesabın ve yorumların, giriş e-postanın gönderildiği saatle eşleştirilemez.
			</li>
			<li>IP adresi kaydı tutmuyoruz, analiz ya da reklam takibi kullanmıyoruz.</li>
		</ul>
		<h2>Başkaları ne görür?</h2>
		<p>
			Değerlendirmeler yalnızca ders, hoca ve dönemle birlikte görünür; yazanın adı, e-postası ya da
			başka bir bilgisi gösterilmez. Hoca isimleri dersi verdikleri için görünür. Hocalar için genel
			puan ya da sıralama yoktur; hocayla ilgili ölçütler yalnızca o dersin sayfasında, o dersin
			değerlendirmelerinden özetlenir.
		</p>
		<h2>Üçüncü taraflar</h2>
		<p>
			Site Cloudflare üzerinde çalışır. Giriş kodları bir e-posta sağlayıcısı (Resend; o
			kullanılamadığında Brevo) üzerinden gönderilir; sağlayıcı iletiyi teslim etmek için adresini
			işler. Bu sağlayıcılar verileri Türkiye dışındaki (ör. ABD'deki ya da AB'deki) sunucularda
			işleyebilir.
		</p>
		<p>
			<a href="/geribildirim">Geri bildirim</a> sayfasından gönderilen mesajlar aynı sağlayıcı üzerinden
			yöneticiye e-postayla iletilir, sitede saklanmaz. Cevap için e-posta adresini yazarsan adres sadece
			o e-postada yer alır.
		</p>
		<h2>Hakların</h2>
		<p>
			"Hesabım" sayfasından değerlendirmelerini düzenleyebilir, silebilir ya da hesabını tüm
			içeriğiyle birlikte silebilirsin.
		</p>
		<p>
			Bildirimlerin hiçbir zaman hesabına bağlı tutulmaz; her biri sana geri götürülemeyen bir
			anahtarla saklanır. Hesabını silsen de sayılmaya devam ederler, böylece hesap silip yeniden
			açarak aynı yorum tekrar bildirilemez.
		</p>
	{/if}
	<p>
		{m.contact()}:
		<a href="/geribildirim">{m.nav_feedback()}</a>{#if data.contact}
			· <a href="mailto:{data.contact}">{data.contact}</a>{/if}
	</p>
</article>
