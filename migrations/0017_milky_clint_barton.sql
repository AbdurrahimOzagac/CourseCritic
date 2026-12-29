ALTER TABLE `universities` ADD `catalog_version` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX `courses_catalog_idx` ON `courses` (`university_id`,`code`,`slug`,`name_tr`,`name_en`,`department_id`,`id`);--> statement-breakpoint

-- Katalog sürümü: bölüm, ders ya da hoca değişince üniversitenin sürümü artar (önbellek anahtarı, bkz. memo.ts)
CREATE TRIGGER `courses_catalog_insert` AFTER INSERT ON `courses` BEGIN
	UPDATE `universities` SET `catalog_version` = `catalog_version` + 1 WHERE `id` = NEW.`university_id`;
END;--> statement-breakpoint
CREATE TRIGGER `courses_catalog_delete` AFTER DELETE ON `courses` BEGIN
	UPDATE `universities` SET `catalog_version` = `catalog_version` + 1 WHERE `id` = OLD.`university_id`;
END;--> statement-breakpoint
CREATE TRIGGER `courses_catalog_update` AFTER UPDATE OF code, slug, name_tr, name_en, department_id, university_id ON `courses` BEGIN
	UPDATE `universities` SET `catalog_version` = `catalog_version` + 1 WHERE `id` IN (OLD.`university_id`, NEW.`university_id`);
END;--> statement-breakpoint
CREATE TRIGGER `departments_catalog_insert` AFTER INSERT ON `departments` BEGIN
	UPDATE `universities` SET `catalog_version` = `catalog_version` + 1 WHERE `id` = NEW.`university_id`;
END;--> statement-breakpoint
CREATE TRIGGER `departments_catalog_delete` AFTER DELETE ON `departments` BEGIN
	UPDATE `universities` SET `catalog_version` = `catalog_version` + 1 WHERE `id` = OLD.`university_id`;
END;--> statement-breakpoint
CREATE TRIGGER `departments_catalog_update` AFTER UPDATE OF code, name_tr, name_en, faculty_tr, faculty_en, university_id ON `departments` BEGIN
	UPDATE `universities` SET `catalog_version` = `catalog_version` + 1 WHERE `id` IN (OLD.`university_id`, NEW.`university_id`);
END;--> statement-breakpoint
CREATE TRIGGER `instructors_catalog_insert` AFTER INSERT ON `instructors` BEGIN
	UPDATE `universities` SET `catalog_version` = `catalog_version` + 1 WHERE `id` = NEW.`university_id`;
END;--> statement-breakpoint
CREATE TRIGGER `instructors_catalog_delete` AFTER DELETE ON `instructors` BEGIN
	UPDATE `universities` SET `catalog_version` = `catalog_version` + 1 WHERE `id` = OLD.`university_id`;
END;--> statement-breakpoint
CREATE TRIGGER `instructors_catalog_update` AFTER UPDATE OF slug, name, status, university_id ON `instructors` BEGIN
	UPDATE `universities` SET `catalog_version` = `catalog_version` + 1 WHERE `id` IN (OLD.`university_id`, NEW.`university_id`);
END;
