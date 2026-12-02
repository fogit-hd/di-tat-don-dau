import { EXPERIENCE_RULES } from '../experience-contracts'
/** Copy from the approved host canvas BAC array. Photo credits stay in attributes. */
export const BAC_STORIES = [
  {
    "portraitBox": [
      956,
      8,
      439,
      530
    ],
    "alt": "Bác Hồ quan sát trận đánh Đông Khê, Chiến dịch Biên giới 1950",
    "creditTitle": "Bác Hồ quan sát trận đánh Đông Khê, Chiến dịch Biên giới 1950 — Ảnh tư liệu 1950 · Wikimedia Commons · PD",
    "storyBox": [
      338,
      70,
      600,
      280
    ],
    "title": "Thu – Đông 1950 · Mặt trận Đông Khê",
    "body": "Bác Hồ trực tiếp ra mặt trận Cao Bằng, quan sát trận đánh mở màn Chiến dịch Biên giới. Hàng vạn dân công cùng bộ đội tiếp tế cho chiến dịch.",
    "closing": "Đại đoàn kết là vấn đề chiến lược của cách mạng"
  },
  {
    "portraitBox": [
      1013,
      8,
      382,
      530
    ],
    "alt": "Chân dung Chủ tịch Hồ Chí Minh, khoảng năm 1946–1947",
    "creditTitle": "Chân dung Chủ tịch Hồ Chí Minh, khoảng năm 1946–1947 — Ảnh tư liệu ~1947 · Wikimedia Commons · PD",
    "storyBox": [
      395,
      70,
      600,
      280
    ],
    "title": "Chân dung Bác · khoảng 1946–1947",
    "body": "Những năm đầu nước Việt Nam Dân chủ Cộng hòa, Bác kêu gọi mọi người Việt Nam đoàn kết, giữ vững nền độc lập giành được ngày 2/9/1945.",
    "closing": "Đại đoàn kết là mục tiêu, nhiệm vụ hàng đầu"
  },
  {
    "portraitBox": [
      963,
      8,
      432,
      530
    ],
    "alt": "Bác Hồ ôm một cháu thiếu nhi, Hà Nội, thập niên 1950",
    "creditTitle": "Bác Hồ ôm một cháu thiếu nhi, Hà Nội, thập niên 1950 — Ảnh tư liệu · Wikimedia Commons · PD",
    "storyBox": [
      345,
      70,
      600,
      280
    ],
    "title": "Bác với thiếu nhi · thập niên 1950",
    "body": "Bác ôm một cháu nhỏ trong buổi gặp gỡ thiếu nhi ở Hà Nội. Với Bác, mỗi người dân, từ cụ già đến em bé, đều là một phần của khối đoàn kết.",
    "closing": "Chủ thể của khối đại đoàn kết là toàn dân"
  },
  {
    "portraitBox": [
      970,
      8,
      425,
      530
    ],
    "alt": "Bác Hồ cúi xem các sản phẩm thủy tinh, bên cạnh đồng chí Đỗ Mười",
    "creditTitle": "Bác Hồ cúi xem các sản phẩm thủy tinh, bên cạnh đồng chí Đỗ Mười — Ảnh tư liệu · Wikimedia Commons · CC BY-SA 4.0",
    "storyBox": [
      352,
      70,
      600,
      280
    ],
    "title": "Bên sản phẩm lao động · trước 1969",
    "body": "Bác cúi xem các sản phẩm thủy tinh; đứng cạnh là đồng chí Đỗ Mười. Bác luôn gần gũi công nhân, nông dân và trí thức.",
    "closing": "Nền tảng là liên minh công – nông – trí"
  },
  {
    "portraitBox": [
      1022,
      8,
      373,
      530
    ],
    "alt": "Chủ tịch Hồ Chí Minh, năm 1967",
    "creditTitle": "Chủ tịch Hồ Chí Minh, năm 1967 — Ảnh: Anefo / Nationaal Archief · CC BY-SA 3.0 nl",
    "storyBox": [
      404,
      70,
      600,
      280
    ],
    "title": "Nụ cười của Bác · ảnh lưu trữ 1967",
    "body": "Những năm cả nước đoàn kết chống Mỹ, cứu nước, Mặt trận Tổ quốc Việt Nam tập hợp mọi giai cấp, dân tộc, tôn giáo.",
    "closing": "Mặt trận là hình thức tổ chức khối đại đoàn kết"
  }
] as const
/** Stage index from presentation time only; it never feeds scoring. */
export const storyStage=(elapsed:number)=>Math.max(0,Math.min(BAC_STORIES.length-1,Math.floor(elapsed/EXPERIENCE_RULES.eraMs)))
