-- Çok üniversiteli yapı. Bölümler, dersler ve hocalar bir üniversiteye bağlanır; kod/slug tekliği üniversite başına olur.
-- Elle düzenlendi:
-- - university_id sütunları DEFAULT 'hacettepe' ile eklenir (mevcut satırlar Hacettepe'nin). SQLite var olan tabloya
--   yabancı anahtarlı NOT NULL sütun ekleyemediği için bu üç tabloda FK yok (şemadaki yorum).
-- - Üniversiteler eklenir. Hacettepe açık, diğerleri gizli (admin panelinden açılır). Diğerlerinin alan adları
--   açılmadan önce doğrulanmalı.
-- - Mevcut kullanıcılar Hacettepe'ye bağlanır; bir sonraki girişte e-posta alan adına göre yeniden yazılır.
CREATE TABLE `universities` (
	`id` text PRIMARY KEY NOT NULL,
	`name_tr` text NOT NULL,
	`name_en` text NOT NULL,
	`short_name` text NOT NULL,
	`domains` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'hidden' NOT NULL,
	`sort_order` integer DEFAULT 100 NOT NULL
);
--> statement-breakpoint
INSERT INTO `universities` (`id`, `name_tr`, `name_en`, `short_name`, `domains`, `status`, `sort_order`) VALUES
	('hacettepe', 'Hacettepe Üniversitesi', 'Hacettepe University', 'Hacettepe', 'hacettepe.edu.tr', 'active', 1),
	('odtu', 'Orta Doğu Teknik Üniversitesi', 'Middle East Technical University', 'ODTÜ', 'metu.edu.tr', 'hidden', 2),
	('bilkent', 'Bilkent Üniversitesi', 'Bilkent University', 'Bilkent', 'ug.bilkent.edu.tr', 'hidden', 3),
	('gazi', 'Gazi Üniversitesi', 'Gazi University', 'Gazi', 'gazi.edu.tr', 'hidden', 4),
	('ankara', 'Ankara Üniversitesi', 'Ankara University', 'Ankara Üni.', 'ogrenci.ankara.edu.tr,ankara.edu.tr', 'hidden', 5),
	('tobb-etu', 'TOBB Ekonomi ve Teknoloji Üniversitesi', 'TOBB University of Economics and Technology', 'TOBB ETÜ', 'etu.edu.tr', 'hidden', 6),
	('tedu', 'TED Üniversitesi', 'TED University', 'TEDÜ', 'tedu.edu.tr', 'hidden', 7),
	('aybu', 'Ankara Yıldırım Beyazıt Üniversitesi', 'Ankara Yıldırım Beyazıt University', 'AYBÜ', 'aybu.edu.tr', 'hidden', 8);
--> statement-breakpoint
DROP INDEX `courses_slug_unique`;--> statement-breakpoint
ALTER TABLE `courses` ADD `university_id` text DEFAULT 'hacettepe' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `courses_university_slug` ON `courses` (`university_id`,`slug`);--> statement-breakpoint
DROP INDEX `departments_code_unique`;--> statement-breakpoint
ALTER TABLE `departments` ADD `university_id` text DEFAULT 'hacettepe' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `departments_university_code` ON `departments` (`university_id`,`code`);--> statement-breakpoint
ALTER TABLE `departments` DROP COLUMN `university`;--> statement-breakpoint
DROP INDEX `instructors_slug_unique`;--> statement-breakpoint
ALTER TABLE `instructors` ADD `university_id` text DEFAULT 'hacettepe' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `instructors_university_slug` ON `instructors` (`university_id`,`slug`);--> statement-breakpoint
ALTER TABLE `users` ADD `university_id` text REFERENCES universities(id) ON DELETE set null;--> statement-breakpoint
UPDATE `users` SET `university_id` = 'hacettepe';
