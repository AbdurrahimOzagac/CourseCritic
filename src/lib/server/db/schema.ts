import { sql } from 'drizzle-orm';
import {
	check,
	index,
	integer,
	primaryKey,
	sqliteTable,
	text,
	uniqueIndex
} from 'drizzle-orm/sqlite-core';
import { dayStart } from '../time';
import {
	ATTENDANCE,
	COURSE_KINDS,
	COURSE_LANGUAGES,
	CURVE_ANSWERS,
	DELIVERY_LANGUAGES,
	FACT_ANSWERS,
	OUTCOMES,
	PARTICIPATION,
	TERMS,
	UNIVERSITY_STATUSES,
	WEEKLY_HOURS
} from '../../constants';

const id = () =>
	text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID());
/**
 * Güne yuvarlanmış oluşturulma zamanı (bkz. lib/server/time.ts). Değeri her eklemede uygulama yazar.
 * Burada `.default(sql…)` olmamalı: Drizzle SQL varsayılanı varsa `$defaultFn`'i çalıştırmaz. Veritabanındaki
 * eski `unixepoch()` varsayılanı sadece elle yazılan SQL (örnek veri) için durur.
 */
const createdAt = () =>
	integer('created_at', { mode: 'timestamp' })
		.notNull()
		.$defaultFn(() => dayStart());

// ---------------------------------------------------------------------------
// Kullanıcılar ve giriş
//
// Anonimlik: e-posta adresi hiçbir tabloda açık metin olarak tutulmaz. Sadece
// AUTH_SECRET ile alınmış HMAC özeti saklanır (bkz. lib/server/crypto.ts).
//
// Kimlikle ilgili tablolar (users, sessions, reviews, reports, login_codes, banned_emails,
// course_suggestions) veritabanında WITHOUT ROWID olarak durur: satırlar rastgele UUID sırasıyla
// saklanır ve dışa aktarılır, eklenme sırası (kim ne zaman giriş yaptı / yazdı) okunamaz.
// Drizzle bunu bilmez; tabloyu yeniden kuran bir migration yazarken korunmalı (migrations.spec.ts denetler).
// ---------------------------------------------------------------------------

export const users = sqliteTable('users', {
	id: id(),
	emailHash: text('email_hash').notNull().unique(),
	/**
	 * E-posta alan adından çıkan üniversite (her girişte yeniden yazılır). Öğrenci sadece kendi üniversitesinin
	 * derslerini değerlendirir. Alan adı bir üniversiteye ait değilse (ör. admin Gmail ile girdiyse) boş kalır.
	 */
	universityId: text('university_id').references(() => universities.id, { onDelete: 'set null' }),
	/** Kabul edilen kullanım koşulları sürümü (`TERMS_VERSION`); 0 = henüz kabul edilmedi. */
	termsVersion: integer('terms_version').notNull().default(0)
});

/** Banlanan e-posta özetleri. Kullanıcı ve içerikleri silinir, özet burada kalır. */
export const bannedEmails = sqliteTable('banned_emails', {
	emailHash: text('email_hash').primaryKey()
});

/**
 * Giriş kodları (en fazla 1 saat saklanır). Hesap özeti burada açık durmaz: aksi halde veritabanını okuyabilen
 * biri, giriş formuna bir öğrencinin adresini yazıp oluşan satırdan o öğrencinin hesabını bulabilirdi.
 */
export const loginCodes = sqliteTable(
	'login_codes',
	{
		id: id(),
		/** HMAC(AUTH_SECRET, 'rl:' + e-posta): sadece saatlik sınır için, hesap özetinden farklı. */
		rateKey: text('rate_key').notNull(),
		/** Hesap özeti, AUTH_SECRET'tan türetilen anahtarla AES-GCM şifreli. */
		accountSealed: text('account_sealed').notNull(),
		codeHash: text('code_hash').notNull(),
		attempts: integer('attempts').notNull().default(0),
		/** Bu cihazda oturum açık kalsın mı (girişte işaretlenen kutu). */
		remember: integer('remember', { mode: 'boolean' }).notNull().default(false),
		expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
		createdAt: createdAt()
	},
	(t) => [index('login_codes_rate_idx').on(t.rateKey)]
);

export const sessions = sqliteTable(
	'sessions',
	{
		/** Çerezdeki token'ın SHA-256 özeti. */
		id: text('id').primaryKey(),
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		/** Gün başına yuvarlanmış ve rastgele kaydırılmış bitiş: giriş günü bundan çıkarılamaz. */
		expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
		/** "Bu cihazda açık kalsın" seçildiyse true: uzun süreli ve kullanıldıkça uzar. */
		persistent: integer('persistent', { mode: 'boolean' }).notNull().default(false)
	},
	(t) => [index('sessions_user_idx').on(t.userId)]
);

// ---------------------------------------------------------------------------
// Üniversiteler, dersler ve hocalar
// ---------------------------------------------------------------------------

/**
 * Üniversiteler. `id` adreste kullanılır (`/odtu/bolum/...`). `hidden` üniversite admin dışında kimseye görünmez ve
 * alan adıyla giriş yapılamaz: veri arkada hazırlanır, admin panelinden tek tıkla açılır (bkz. lib/server/universities.ts).
 */
export const universities = sqliteTable('universities', {
	id: text('id').primaryKey(),
	nameTr: text('name_tr').notNull(),
	nameEn: text('name_en').notNull(),
	/** Başlıkta ve listelerde kısa ad, ör. "ODTÜ" */
	shortName: text('short_name').notNull(),
	/** Öğrenci e-posta alan adları, virgülle ayrılmış, tam eşleşme (alt alan adları ayrıca yazılır). */
	domains: text('domains').notNull().default(''),
	status: text('status', { enum: UNIVERSITY_STATUSES }).notNull().default('hidden'),
	/** Listelerdeki sıra (küçük önce). */
	sortOrder: integer('sort_order').notNull().default(100),
	/**
	 * Katalog sürümü: üniversitenin bölüm, ders ya da hocası değişince veritabanı tetikleyicisiyle artar (migration
	 * 0017). Bölüm listesi ve arama dizini bu sürümle önbelleğe alınır; değişiklik bir sonraki istekte görünür.
	 */
	catalogVersion: integer('catalog_version').notNull().default(0)
});

/**
 * Üniversitenin bölümleri (ve SEC / ortak dersler gibi bölüm dışı birimler). Hacettepe listesi
 * seed/departments.hacettepe.csv'den gelir. `code` üniversite içinde tektir ve adreste kullanılır
 * (`/hacettepe/bolum/matematik`). Öğrenci bölüm seçimini tarayıcıda saklar, hesaba bağlanmaz.
 */
export const departments = sqliteTable(
	'departments',
	{
		id: id(),
		/**
		 * universities.id. Veritabanında yabancı anahtar yok: SQLite var olan tabloya FK'li NOT NULL sütun ekleyemez
		 * (migration 0011). Değeri uygulama yazar; üniversite silinmez.
		 */
		universityId: text('university_id').notNull(),
		code: text('code').notNull(),
		nameTr: text('name_tr').notNull(),
		nameEn: text('name_en').notNull(),
		facultyTr: text('faculty_tr'),
		facultyEn: text('faculty_en')
	},
	(t) => [uniqueIndex('departments_university_code').on(t.universityId, t.code)]
);

export const courses = sqliteTable(
	'courses',
	{
		id: id(),
		/** Bölümün üniversitesi (tekillik ve sorgular için ayrıca tutulur). */
		universityId: text('university_id').notNull(),
		departmentId: text('department_id')
			.notNull()
			.references(() => departments.id),
		/** Görünen kod, ör. "BBM 342" */
		code: text('code').notNull(),
		/** URL'de kullanılan kod, ör. "bbm342". Üniversite içinde tektir. */
		slug: text('slug').notNull(),
		nameTr: text('name_tr').notNull(),
		nameEn: text('name_en'),
		descriptionTr: text('description_tr'),
		descriptionEn: text('description_en'),
		credits: integer('credits'),
		ects: integer('ects'),
		/** Kaçıncı sınıfta alındığı (1-4) */
		yearLevel: integer('year_level'),
		kind: text('kind', { enum: COURSE_KINDS }),
		/** Resmi ders dili (fiilen hangi dilde işlendiği değerlendirmelerde sorulur). */
		language: text('language', { enum: COURSE_LANGUAGES }),
		prerequisites: text('prerequisites'),
		createdAt: createdAt()
	},
	(t) => [
		index('courses_department_idx').on(t.departmentId),
		uniqueIndex('courses_university_slug').on(t.universityId, t.slug),
		// Arama dizini ve bölüm ders sayıları bu indeksten okunur (tabloya gitmeden, sıralı)
		index('courses_catalog_idx').on(
			t.universityId,
			t.code,
			t.slug,
			t.nameTr,
			t.nameEn,
			t.departmentId,
			t.id
		)
	]
);

/** Eşdeğer dersler (ör. müfredat değişince yeni koda geçen ders). Çift sıralı saklanır: courseA < courseB. */
export const courseEquivalents = sqliteTable(
	'course_equivalents',
	{
		courseA: text('course_a')
			.notNull()
			.references(() => courses.id, { onDelete: 'cascade' }),
		courseB: text('course_b')
			.notNull()
			.references(() => courses.id, { onDelete: 'cascade' })
	},
	(t) => [
		primaryKey({ columns: [t.courseA, t.courseB] }),
		check('equiv_order', sql`${t.courseA} < ${t.courseB}`)
	]
);

/** Hocalar üniversiteye bağlıdır: iki okulda aynı isim ayrı kayıttır. `slug` üniversite içinde tektir. */
export const instructors = sqliteTable(
	'instructors',
	{
		id: id(),
		universityId: text('university_id').notNull(),
		name: text('name').notNull(),
		slug: text('slug').notNull(),
		/** Kullanıcıların eklediği hocalar admin onayına kadar "pending" kalır. */
		status: text('status', { enum: ['approved', 'pending'] })
			.notNull()
			.default('approved'),
		createdBy: text('created_by').references(() => users.id, { onDelete: 'set null' }),
		createdAt: createdAt()
	},
	(t) => [uniqueIndex('instructors_university_slug').on(t.universityId, t.slug)]
);

/** Admin'in bildiği ders–hoca eşleşmeleri. Değerlendirmelerden gelen eşleşmeler ayrıca hesaplanır. */
export const courseInstructors = sqliteTable(
	'course_instructors',
	{
		courseId: text('course_id')
			.notNull()
			.references(() => courses.id, { onDelete: 'cascade' }),
		instructorId: text('instructor_id')
			.notNull()
			.references(() => instructors.id, { onDelete: 'cascade' })
	},
	(t) => [primaryKey({ columns: [t.courseId, t.instructorId] })]
);

// ---------------------------------------------------------------------------
// Değerlendirmeler
//
// En küçük birim: ders + hoca + dönem (akademik yıl + yarıyıl).
// ---------------------------------------------------------------------------

export const reviews = sqliteTable(
	'reviews',
	{
		id: id(),
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		courseId: text('course_id')
			.notNull()
			.references(() => courses.id, { onDelete: 'cascade' }),
		instructorId: text('instructor_id')
			.notNull()
			.references(() => instructors.id, { onDelete: 'cascade' }),
		/** Akademik yılın başladığı yıl. 2025 → "2025-2026" */
		academicYear: integer('academic_year').notNull(),
		term: text('term', { enum: TERMS }).notNull(),

		// 7 basamaklı ölçekler (1-7). Hepsi isteğe bağlı; boş bırakılan kriter ortalamaya girmez.
		difficulty: integer('difficulty'),
		workload: integer('workload'),
		teachingValue: integer('teaching_value'),
		instructorClarity: integer('instructor_clarity'),
		instructorAttitude: integer('instructor_attitude'),
		instructorExpertise: integer('instructor_expertise'),
		// Aralık 2026'da eklenen kriterler (1-7; aralık uygulamada denetlenir, tabloyu yeniden kurmamak için CHECK yok)
		practicalValue: integer('practical_value'),
		enjoyment: integer('enjoyment'),
		materials: integer('materials'),
		organization: integer('organization'),
		examAlignment: integer('exam_alignment'),
		examRepetition: integer('exam_repetition'),
		gradingFairness: integer('grading_fairness'),
		gradingGenerosity: integer('grading_generosity'),
		instructorAvailability: integer('instructor_availability'),
		instructorLanguage: integer('instructor_language'),
		recommend: integer('recommend'),

		// Tek seçimli sorular
		deliveryLanguage: text('delivery_language', { enum: DELIVERY_LANGUAGES }),
		attendance: text('attendance', { enum: ATTENDANCE }),
		/** Yoklama "Diğer" ise öğrencinin kısa açıklaması (küfür denetiminden geçer) */
		attendanceOther: text('attendance_other'),
		weeklyHours: text('weekly_hours', { enum: WEEKLY_HOURS }),
		participation: text('participation', { enum: PARTICIPATION }),

		// Evet / Hayır (boş = bilmiyorum); çan eğrisi aşağıdaki `curve` sütunu
		midterm: text('has_midterm', { enum: FACT_ANSWERS }),
		final: text('has_final', { enum: FACT_ANSWERS }),
		quiz: text('has_quiz', { enum: FACT_ANSWERS }),
		homework: text('has_homework', { enum: FACT_ANSWERS }),
		project: text('has_project', { enum: FACT_ANSWERS }),
		presentation: text('has_presentation', { enum: FACT_ANSWERS }),
		groupWork: text('has_group_work', { enum: FACT_ANSWERS }),
		lab: text('has_lab', { enum: FACT_ANSWERS }),
		openBook: text('open_book', { enum: FACT_ANSWERS }),
		onlineExams: text('online_exams', { enum: FACT_ANSWERS }),
		recordings: text('recordings_shared', { enum: FACT_ANSWERS }),
		onlineHybrid: text('online_hybrid', { enum: FACT_ANSWERS }),
		slidesShared: text('slides_shared', { enum: FACT_ANSWERS }),
		textbookRequired: text('textbook_required', { enum: FACT_ANSWERS }),
		pastExams: text('past_exams_available', { enum: FACT_ANSWERS }),
		examsShown: text('exams_shown', { enum: FACT_ANSWERS }),
		attendanceGraded: text('attendance_graded', { enum: FACT_ANSWERS }),

		// İsteğe bağlı bilgiler
		attempts: integer('attempts'),
		outcome: text('outcome', { enum: OUTCOMES }),
		/** O dönem sınıf ortalaması, yaklaşık (0-100) */
		classAverage: integer('class_average'),
		curve: text('curve', { enum: CURVE_ANSWERS }),
		comment: text('comment'),

		status: text('status', { enum: ['published', 'hidden'] })
			.notNull()
			.default('published'),
		reportCount: integer('report_count').notNull().default(0),
		createdAt: createdAt(),
		updatedAt: integer('updated_at', { mode: 'timestamp' })
	},
	(t) => [
		uniqueIndex('reviews_unique_offering').on(
			t.userId,
			t.courseId,
			t.instructorId,
			t.academicYear,
			t.term
		),
		index('reviews_course_idx').on(t.courseId),
		index('reviews_instructor_idx').on(t.instructorId),
		check(
			'reviews_scale_range',
			sql`${t.difficulty} BETWEEN 1 AND 7 AND ${t.workload} BETWEEN 1 AND 7 AND ${t.teachingValue} BETWEEN 1 AND 7 AND ${t.instructorClarity} BETWEEN 1 AND 7 AND ${t.instructorAttitude} BETWEEN 1 AND 7 AND ${t.instructorExpertise} BETWEEN 1 AND 7`
		)
	]
);

/**
 * Bildirimler. Bir kişi bir yorumu bir kez bildirebilir; kişi `reporterKey` ile tanınır, kullanıcı kimliğiyle değil.
 * Böylece hesabı silip yeniden açmak yeni bir bildirim hakkı vermez.
 */
export const reports = sqliteTable(
	'reports',
	{
		reviewId: text('review_id')
			.notNull()
			.references(() => reviews.id, { onDelete: 'cascade' }),
		/**
		 * HMAC(AUTH_SECRET, yorum + e-posta özeti). Hesap silinip yeniden açılsa da aynı kalır. Yorum başına farklı
		 * olduğu için bir kişinin farklı yorumlara yaptığı bildirimler birbirine bağlanamaz.
		 */
		reporterKey: text('reporter_key').notNull(),
		/** Bildirim nedeni. Kimseye bağlı değildir (tabloda kullanıcı kimliği yok). */
		reason: text('reason'),
		/** Admin yorumu geri açınca işaretlenir: artık sayılmaz, aynı kişi o yorumu tekrar bildiremez. */
		dismissed: integer('dismissed', { mode: 'boolean' }).notNull().default(false)
	},
	(t) => [primaryKey({ columns: [t.reviewId, t.reporterKey] })]
);

/**
 * Öğrencilerin ekleme sınırları (bkz. lib/server/limits.ts): yeni hoca ayda 30, yeni ders önerisi hesap başına 120.
 * Kullanıcıya ya da eklenen kayda bağlanmaz: `key`, HMAC(AUTH_SECRET, tür + kullanıcı özeti + dönem) değeridir;
 * sadece sayılır, kimin ne eklediği anlaşılamaz.
 */
export const addLimits = sqliteTable('add_limits', {
	key: text('key').primaryKey(),
	kind: text('kind', { enum: ['instructor', 'course', 'feedback', 'review'] }).notNull(),
	/**
	 * Hoca için ay numarası (yıl * 12 + ay), ders için 0 (hesap ömrü boyunca), geri bildirim için gün numarası.
	 * Eski dönemler silinir.
	 */
	period: integer('period').notNull(),
	count: integer('count').notNull().default(0)
});

/** Öğrencilerin ders bilgisi düzeltme / yeni ders önerileri. Admin onaylayınca uygulanır. */
export const courseSuggestions = sqliteTable('course_suggestions', {
	id: id(),
	userId: text('user_id')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	/** null ise yeni ders önerisi */
	courseId: text('course_id').references(() => courses.id, { onDelete: 'cascade' }),
	/** CourseFields JSON */
	payload: text('payload').notNull(),
	note: text('note'),
	createdAt: createdAt()
});
