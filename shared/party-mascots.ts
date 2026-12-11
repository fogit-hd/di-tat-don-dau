/**
 * Shared party mascot catalog, achievements and xu economy.
 * Source of truth; `node scripts/sync-party-contracts.cjs` copies it into backend and frontend.
 * Pure data and functions only: no imports.
 */

export const SPECIES = {
  trau: { name: 'Trâu Lì', mark: 'khăn rằn và cặp sừng cong' },
  meo: { name: 'Mèo Mướp', mark: 'đuôi cong dấu hỏi' },
  'ca-chep': { name: 'Cá Chép Vàng', mark: 'mào vàng hoá rồng' },
  'chim-lac': { name: 'Chim Lạc', mark: 'ba lông mào trống đồng' },
  rua: { name: 'Rùa Gươm', mark: 'thanh gươm vàng sau mai' },
  voi: { name: 'Voi Chiêng', mark: 'khăn đội đầu có tua' },
  khi: { name: 'Khỉ Lém', mark: 'đuôi xoắn vòng qua đầu' },
  ga: { name: 'Gà Gáy', mark: 'đuôi xoè và mào đỏ' },
  cu: { name: 'Cú Thông Thái', mark: 'cặp kính tròn' },
  tho: { name: 'Thỏ Ngọc', mark: 'vầng trăng khuyết trên trán' },
  ho: { name: 'Hổ Đông Hồ', mark: 'răng nanh và vằn trán' },
  rong: { name: 'Rồng Mây', mark: 'sừng cuộn mây và râu dài' },
  cho: { name: 'Chó Vện', mark: 'tai cụp và đốm quanh mắt' },
  heo: { name: 'Heo Đất', mark: 'khe bỏ tiền trên lưng' },
  'gau-truc': { name: 'Gấu Trúc', mark: 'nhánh tre ngậm miệng' },
  cao: { name: 'Cáo Lửa', mark: 'đuôi bông chóp trắng' },
  ech: { name: 'Ếch Cốm', mark: 'mắt lồi trên đỉnh và má hồng' },
  chuot: { name: 'Chuột Nhắt', mark: 'đôi tai tròn thật to' },
  de: { name: 'Dê Núi', mark: 'râu cằm và sừng xoắn' },
  ngua: { name: 'Ngựa Ô', mark: 'bờm tung gió' },
  'chim-canh-cut': { name: 'Cánh Cụt', mark: 'bụng trắng hình trái tim' },
  'bach-tuoc': { name: 'Bạch Tuộc', mark: 'xúc tu uốn sóng' },
  cua: { name: 'Cua Đồng', mark: 'hai càng giơ cao' },
  soc: { name: 'Sóc Nâu', mark: 'đuôi bông cuộn và hạt dẻ' },
  'phuong-hoang': { name: 'Phượng Hoàng', mark: 'đuôi lửa năm sắc' },
  'ky-lan': { name: 'Kỳ Lân', mark: 'sừng ngọc và vảy mây' },
  lan: { name: 'Lân Múa', mark: 'đầu lân có gương và bông đỏ' },
  hac: { name: 'Hạc Đồng', mark: 'cổ dài và đỉnh đầu đỏ' },
  'ca-ong': { name: 'Cá Ông', mark: 'vòi phun nước' },
  'ngua-sat': { name: 'Ngựa Sắt', mark: 'bờm lửa' },
} as const
export type SpeciesId = keyof typeof SPECIES

export const ACCESSORIES = {
  'non-la': 'nón lá', 'kinh-ram': 'kính râm', 'khan-len': 'khăn len', 'mu-dau-bep': 'mũ đầu bếp', 'mu-cu-nhan': 'mũ cử nhân',
  'tai-nghe': 'tai nghe', 'mu-len': 'mũ len', 'no-hong': 'nơ hồng', 'mu-sinh-nhat': 'mũ sinh nhật', 'kinh-boi': 'kính bơi',
  'kinh-phi-cong': 'kính phi công', 'hoa-sen': 'hoa sen cài tai', 'no-co': 'nơ cổ',
  'vuong-mien': 'vương miện', 'hao-quang': 'vầng hào quang', 'mu-trang-nguyen': 'mũ trạng nguyên', 'den-long': 'đèn lồng',
} as const
export type AccessoryId = keyof typeof ACCESSORIES

export const SKINS = { dong: 'Đồng', vang: 'Vàng', ngoc: 'Ngọc', dem: 'Đêm sao' } as const
export type SkinId = keyof typeof SKINS

export type MascotRarity = 'thuong' | 'hiem' | 'quy' | 'huyen-thoai'
export const RARITY_NAME: Record<MascotRarity, string> = { thuong: 'Thường', hiem: 'Hiếm', quy: 'Quý', 'huyen-thoai': 'Huyền thoại' }
export const PRICE: Record<MascotRarity, number> = { thuong: 0, hiem: 300, quy: 800, 'huyen-thoai': 2000 }

export type MascotUnlock = { kind: 'free' } | { kind: 'shop' } | { kind: 'achievement'; achievement: AchievementId }
export type MascotDef = { id: string; species: SpeciesId; accessory?: AccessoryId; skin?: SkinId; name: string; mark: string; rarity: MascotRarity; unlock: MascotUnlock }

type Row = [species: SpeciesId, accessory: AccessoryId | null, skin: SkinId | null, name: string, rarity: MascotRarity, unlock: 'free' | 'shop' | AchievementId]
const ROWS: Row[] = [
  ...(Object.keys(SPECIES) as SpeciesId[]).slice(0, 24).map((s): Row => [s, null, null, SPECIES[s].name, 'thuong', 'free']),
  ['trau', 'non-la', null, 'Trâu Nón Lá', 'thuong', 'free'], ['meo', 'kinh-ram', null, 'Mèo Ngầu', 'thuong', 'free'],
  ['cho', 'khan-len', null, 'Chó Khăn Len', 'thuong', 'free'], ['heo', 'mu-dau-bep', null, 'Heo Đầu Bếp', 'thuong', 'free'],
  ['cu', 'mu-cu-nhan', null, 'Cú Cử Nhân', 'thuong', 'free'], ['ech', 'tai-nghe', null, 'Ếch DJ', 'thuong', 'free'],
  ['gau-truc', 'mu-len', null, 'Gấu Trúc Mũ Len', 'thuong', 'free'], ['tho', 'no-hong', null, 'Thỏ Nơ Hồng', 'thuong', 'free'],
  ['ga', 'mu-sinh-nhat', null, 'Gà Tiệc Tùng', 'thuong', 'free'], ['chim-canh-cut', 'kinh-boi', null, 'Cánh Cụt Bơi Lội', 'thuong', 'free'],
  ['cao', 'kinh-phi-cong', null, 'Cáo Phi Công', 'thuong', 'free'], ['voi', 'hoa-sen', null, 'Voi Hoa Sen', 'thuong', 'free'],
  ['khi', 'tai-nghe', null, 'Khỉ Nghe Nhạc', 'thuong', 'free'], ['chuot', 'mu-dau-bep', null, 'Chuột Đầu Bếp', 'thuong', 'free'],
  ['de', 'khan-len', null, 'Dê Khăn Len', 'thuong', 'free'], ['ngua', 'non-la', null, 'Ngựa Nón Lá', 'thuong', 'free'],
  ['bach-tuoc', 'kinh-ram', null, 'Bạch Tuộc Ngầu', 'thuong', 'free'], ['cua', 'mu-sinh-nhat', null, 'Cua Tiệc Tùng', 'thuong', 'free'],
  ['soc', 'mu-len', null, 'Sóc Mũ Len', 'thuong', 'free'], ['ca-chep', 'no-co', null, 'Cá Chép Lịch Lãm', 'thuong', 'free'],
  ['rua', 'mu-cu-nhan', null, 'Rùa Cử Nhân', 'thuong', 'free'], ['ho', 'kinh-ram', null, 'Hổ Ngầu', 'thuong', 'free'],
  ['rong', 'mu-sinh-nhat', null, 'Rồng Tiệc Tùng', 'thuong', 'free'], ['chim-lac', 'tai-nghe', null, 'Chim Lạc Hát Ca', 'thuong', 'free'],
  ['meo', 'no-co', null, 'Mèo Lịch Lãm', 'thuong', 'free'], ['heo', 'hoa-sen', null, 'Heo Hoa Sen', 'thuong', 'free'],
  ['tho', 'non-la', null, 'Thỏ Nón Lá', 'thuong', 'free'], ['gau-truc', 'kinh-phi-cong', null, 'Gấu Trúc Phi Công', 'thuong', 'free'],
  ['cho', 'kinh-boi', null, 'Chó Bơi Lội', 'thuong', 'free'], ['ech', 'non-la', null, 'Ếch Nón Lá', 'thuong', 'free'],
  // Locked: one mascot per achievement.
  ['heo', 'den-long', null, 'Heo Trung Thu', 'hiem', 'lan-dau'], ['tho', 'hao-quang', null, 'Thỏ Thiên Thần', 'hiem', 'tay-choi'],
  ['ca-ong', null, null, 'Cá Ông', 'huyen-thoai', 'lao-lang'], ['meo', 'vuong-mien', null, 'Mèo Hoàng Gia', 'quy', 'nhat-bang'],
  ['phuong-hoang', null, null, 'Phượng Hoàng', 'huyen-thoai', 'vo-dich'], ['rong', 'vuong-mien', null, 'Rồng Vương', 'quy', 'buc-vinh-danh'],
  ['cu', 'mu-trang-nguyen', null, 'Cú Trạng Nguyên', 'hiem', 'chuoi-5'], ['ngua-sat', null, null, 'Ngựa Sắt', 'huyen-thoai', 'chuoi-10'],
  ['hac', null, null, 'Hạc Đồng', 'huyen-thoai', 'bach-phat'], ['ky-lan', null, null, 'Kỳ Lân', 'huyen-thoai', 'da-tai'],
  ['trau', 'mu-trang-nguyen', null, 'Trâu Trạng Nguyên', 'quy', 'diem-cao'], ['ho', 'vuong-mien', null, 'Hổ Chúa', 'quy', 'nha-suu-tap'],
  // Locked: shop.
  ['lan', null, null, 'Lân Múa', 'huyen-thoai', 'shop'],
  ['trau', null, 'dong', 'Trâu Đồng', 'quy', 'shop'], ['chim-lac', null, 'dong', 'Chim Lạc Đồng', 'quy', 'shop'],
  ['ca-chep', null, 'vang', 'Cá Chép Hoá Vàng', 'quy', 'shop'], ['voi', null, 'dong', 'Voi Đồng', 'quy', 'shop'],
  ['rua', null, 'ngoc', 'Rùa Ngọc', 'hiem', 'shop'], ['meo', null, 'dem', 'Mèo Đêm Sao', 'hiem', 'shop'],
  ['cu', null, 'dem', 'Cú Đêm Sao', 'hiem', 'shop'], ['cao', null, 'vang', 'Cáo Vàng', 'hiem', 'shop'],
  ['ech', null, 'ngoc', 'Ếch Ngọc', 'hiem', 'shop'], ['gau-truc', null, 'dem', 'Gấu Trúc Đêm Sao', 'hiem', 'shop'],
  ['bach-tuoc', null, 'ngoc', 'Bạch Tuộc Ngọc', 'hiem', 'shop'], ['soc', null, 'vang', 'Sóc Vàng', 'hiem', 'shop'],
  ['khi', 'den-long', null, 'Khỉ Rước Đèn', 'hiem', 'shop'], ['ngua', 'den-long', null, 'Ngựa Rước Đèn', 'hiem', 'shop'],
  ['chuot', 'hao-quang', null, 'Chuột Thiên Thần', 'hiem', 'shop'], ['ga', 'mu-trang-nguyen', null, 'Gà Trạng Nguyên', 'quy', 'shop'],
  ['cho', 'vuong-mien', null, 'Chó Hoàng Gia', 'quy', 'shop'],
]

export const MASCOTS: MascotDef[] = ROWS.map(([species, accessory, skin, name, rarity, unlock]) => ({
  id: [species, accessory, skin].filter(Boolean).join('--'),
  species, ...(accessory ? { accessory } : {}), ...(skin ? { skin } : {}), name, rarity,
  mark: skin ? `bộ áo ${SKINS[skin]} lấp lánh` : accessory ? ACCESSORIES[accessory] : SPECIES[species].mark,
  unlock: unlock === 'free' ? { kind: 'free' } : unlock === 'shop' ? { kind: 'shop' } : { kind: 'achievement', achievement: unlock },
}))
export const MASCOT_BY_ID: ReadonlyMap<string, MascotDef> = new Map(MASCOTS.map(m => [m.id, m]))
export const FREE_MASCOT_IDS = MASCOTS.filter(m => m.unlock.kind === 'free').map(m => m.id)
export function mascotPrice(m: MascotDef) { return m.unlock.kind === 'shop' ? PRICE[m.rarity] : 0 }

/** Lifetime stats kept on the profile. `kinds` counts distinct party games finished. */
export type PartyStats = { games: number; wins: number; podiums: number; bestStreak: number; correct: number; points: number; kinds: string[] }
export const EMPTY_STATS: PartyStats = { games: 0, wins: 0, podiums: 0, bestStreak: 0, correct: 0, points: 0, kinds: [] }

export const ACHIEVEMENTS = {
  'lan-dau': { name: 'Lần đầu ra quân', detail: 'Chơi xong 1 ván', goal: 1, xu: 20 },
  'tay-choi': { name: 'Tay chơi', detail: 'Chơi xong 10 ván', goal: 10, xu: 50 },
  'lao-lang': { name: 'Lão làng', detail: 'Chơi xong 50 ván', goal: 50, xu: 200 },
  'nhat-bang': { name: 'Nhất bảng', detail: 'Về nhất 1 lần (phòng từ 3 người)', goal: 1, xu: 50 },
  'vo-dich': { name: 'Vô địch', detail: 'Về nhất 5 lần', goal: 5, xu: 200 },
  'buc-vinh-danh': { name: 'Khách quen bục vinh danh', detail: 'Vào top 3 tổng cộng 10 lần', goal: 10, xu: 100 },
  'chuoi-5': { name: 'Chuỗi 5', detail: 'Đúng liên tiếp 5 lần trong một ván', goal: 5, xu: 50 },
  'chuoi-10': { name: 'Chuỗi 10', detail: 'Đúng liên tiếp 10 lần trong một ván', goal: 10, xu: 150 },
  'bach-phat': { name: 'Bách phát bách trúng', detail: 'Tổng cộng 100 lần đúng', goal: 100, xu: 150 },
  'da-tai': { name: 'Đa tài', detail: 'Chơi đủ 6 trò party khác nhau', goal: 6, xu: 150 },
  'diem-cao': { name: 'Cao thủ tích điểm', detail: 'Tích luỹ 100.000 điểm', goal: 100000, xu: 100 },
  'nha-suu-tap': { name: 'Nhà sưu tầm', detail: 'Sở hữu 10 linh vật bị khoá', goal: 10, xu: 100 },
} as const
export type AchievementId = keyof typeof ACHIEVEMENTS

export function achievementValue(id: AchievementId, stats: PartyStats, lockedOwned: number): number {
  switch (id) {
    case 'lan-dau': case 'tay-choi': case 'lao-lang': return stats.games
    case 'nhat-bang': case 'vo-dich': return stats.wins
    case 'buc-vinh-danh': return stats.podiums
    case 'chuoi-5': case 'chuoi-10': return stats.bestStreak
    case 'bach-phat': return stats.correct
    case 'da-tai': return stats.kinds.length
    case 'diem-cao': return stats.points
    case 'nha-suu-tap': return lockedOwned
  }
}
export function achievementMascot(id: AchievementId) {
  return MASCOTS.find(m => m.unlock.kind === 'achievement' && m.unlock.achievement === id)!
}

/** One player's line in a finished game, produced by the game engine (server-authoritative). */
export type PartyResult = { playerId: string; rank: number; score: number; correct: number; bestStreak: number }
export const MIN_RANKED_PLAYERS = 3

/** Xu for one finished game: 10 for playing, rank bonus in rooms of 3+, 2 per correct answer up to 30. */
export function gameXu(result: Pick<PartyResult, 'rank' | 'correct'>, players: number) {
  const ranked = players >= MIN_RANKED_PLAYERS
  const rank = !ranked ? 0 : result.rank === 1 ? 40 : result.rank === 2 ? 25 : result.rank === 3 ? 15 : result.rank <= Math.ceil(players / 2) ? 5 : 0
  return 10 + rank + Math.min(30, 2 * Math.max(0, result.correct))
}

/** Shared scoring scale: a correct answer is 500 plus up to 500 for speed; streaks add 100 per step, up to 500. */
export const ANSWER_BASE = 500, ANSWER_SPEED = 500, STREAK_STEP = 100, STREAK_CAP = 500
export function answerPoints(remainingMs: number, windowMs: number) {
  const ratio = windowMs > 0 ? Math.min(1, Math.max(0, remainingMs / windowMs)) : 0
  return ANSWER_BASE + Math.round(ANSWER_SPEED * ratio)
}
/** Bonus for the answer that brings the streak to `streak` (1 = first correct answer, no bonus). */
export function streakBonus(streak: number) { return Math.min(STREAK_CAP, STREAK_STEP * Math.max(0, streak - 1)) }
