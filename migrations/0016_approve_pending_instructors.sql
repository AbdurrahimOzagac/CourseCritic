-- Hoca onayı kaldırıldı (Aralık 2026): bekleyen hocalar ve değerlendirmeleri görünür olur
UPDATE `instructors` SET `status` = 'approved' WHERE `status` = 'pending';
