// =========================================================================
// CONFIG — Gom toàn bộ thông số cây thông, bối cảnh phòng, quà, bokeh & chữ
// =========================================================================
export const CONFIG = {
  // Thời gian hoạt ảnh cây thông (GIỮ NGUYÊN)
  introPause: 0.24,           // Khoảng lặng đầu để thấy rõ thân cây gỗ ở giây 0
  duration: 7.50,             // Tổng thời gian mọc tán cây & dây đèn (~7.5-8s)
  starAppearTime: 7.48,       // Thời điểm ngôi sao đỉnh bắt đầu xuất hiện (~7.5s)
  branchGrowDuration: 0.58,   // Thời lượng mọc mượt của từng cụm cành
  lightGrowDuration: 0.30,    // Thời lượng sáng lên của từng bóng đèn
  ornamentGrowDuration: 0.50, // Thời lượng nảy nhẹ của từng quả châu
  starGrowDuration: 0.55,     // Thời lượng xuất hiện của ngôi sao đỉnh

  // Kích thước & số lượng phần tử cây thông (GIỮ NGUYÊN)
  treeHeight: 5.35,
  baseRadius: 2.24,
  foliageStartY: 0.44,
  turns: 6.5,                 // Số vòng dây đèn xoắn ốc (5-7 vòng)
  branchCount: 440,           // Giảm tải tán lá, bù kích thước nhẹ để giữ độ phủ tròn đầy
  ornamentCount: 60,          // Số quả châu đỏ ruby & vàng đồng champagne (InstancedMesh)
  lightCount: 180,            // Số bóng đèn vàng ấm dọc đường xoắn ốc

  // Tốc độ xoay & đung đưa (GIỮ NGUYÊN)
  rotationSpeed: 0.26,        // Tốc độ xoay trục Y của cây (rad/s)
  starSwayAmp: 0.22,          // Biên độ đung đưa ngôi sao
  starSwaySpeed: 1.6,         // Tần số đung đưa ngôi sao

  // Hậu kỳ Bloom vừa phải (GIỮ NGUYÊN)
  bloom: {
    strength: 0.46,
    radius: 0.42,
    threshold: 0.88
  },

  music: {
    masterVolume: 0.16,
    fadeSeconds: 0.7,
    tempo: 148,
    staccato: 0.72,
    phraseGapSeconds: 0,
    melodyVolume: 0.56,
    bassVolume: 0.28,
    harmonyVolume: 0.11,
    sleighBellsEnabled: true,
    sleighBellVolume: 0.085,
    sleighBellDuration: 0.12,
    chords: [
      // Verse (16 measures): [bass, h1, h2, h3, backingLevel, bellLevel]
      [48, 52, 55, 60, 0.65, 0.25], // 1. C
      [48, 52, 55, 60, 0.65, 0.25], // 2. C
      [48, 52, 55, 60, 0.65, 0.25], // 3. C
      [53, 53, 57, 60, 0.65, 0.25], // 4. F
      [53, 53, 57, 60, 0.65, 0.25], // 5. F
      [55, 55, 59, 62, 0.65, 0.25], // 6. G
      [55, 55, 59, 62, 0.65, 0.25], // 7. G
      [48, 52, 55, 60, 0.65, 0.25], // 8. C
      [48, 52, 55, 60, 0.65, 0.25], // 9. C
      [48, 52, 55, 60, 0.65, 0.25], // 10. C
      [48, 52, 55, 60, 0.65, 0.25], // 11. C
      [53, 53, 57, 60, 0.65, 0.25], // 12. F
      [53, 53, 57, 60, 0.65, 0.25], // 13. F
      [55, 55, 59, 62, 0.65, 0.25], // 14. G
      [55, 53, 59, 62, 0.65, 0.25], // 15. G7
      [48, 52, 55, 60, 0.65, 0.25], // 16. C

      // Chorus (16 measures): fuller backing and sleigh bells.
      [48, 52, 55, 60, 1.0, 1.0],   // 1. C
      [48, 52, 55, 60, 1.0, 1.0],   // 2. C
      [48, 52, 55, 60, 1.0, 1.0],   // 3. C
      [48, 52, 55, 60, 1.0, 1.0],   // 4. C
      [53, 53, 57, 60, 1.0, 1.0],   // 5. F
      [48, 52, 55, 60, 1.0, 1.0],   // 6. C
      [50, 54, 57, 60, 1.0, 1.0],   // 7. D7
      [55, 55, 59, 62, 1.0, 1.0],   // 8. G
      [48, 52, 55, 60, 1.0, 1.0],   // 9. C
      [48, 52, 55, 60, 1.0, 1.0],   // 10. C
      [48, 52, 55, 60, 1.0, 1.0],   // 11. C
      [48, 52, 55, 60, 1.0, 1.0],   // 12. C
      [53, 53, 57, 60, 1.0, 1.0],   // 13. F
      [48, 52, 55, 60, 1.0, 1.0],   // 14. C
      [55, 53, 59, 62, 1.0, 1.0],   // 15. G7
      [48, 52, 55, 60, 0.7, 0.4]    // 16. C
    ],
    melody: [
      // Verse (16 bars x 4 beats)
      [55, 1], [64, 1], [62, 1], [60, 1],
      [55, 2.5], [null, 0.5], [55, 0.5], [55, 0.5],
      [55, 1], [64, 1], [62, 1], [60, 1],
      [57, 3], [null, 1],
      [57, 1], [65, 1], [64, 1], [62, 1],
      [59, 3], [null, 1],
      [67, 1], [67, 1], [65, 1], [62, 1],
      [64, 3], [null, 1],
      [55, 1], [64, 1], [62, 1], [60, 1],
      [55, 3], [null, 1],
      [55, 1], [64, 1], [62, 1], [60, 1],
      [57, 3], [null, 1],
      [57, 1], [65, 1], [64, 1], [62, 1],
      [67, 1], [67, 1], [67, 1], [67, 0.5], [67, 0.5],
      [69, 1], [67, 1], [65, 1], [62, 1],
      [60, 3], [null, 1],

      // Chorus (16 bars x 4 beats)
      [64, 1], [64, 1], [64, 2],
      [64, 1], [64, 1], [64, 2],
      [64, 1], [67, 1], [60, 1.5], [62, 0.5],
      [64, 4],
      [65, 1], [65, 1], [65, 1.5], [65, 0.5],
      [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5],
      [64, 1], [62, 1], [62, 1], [64, 1],
      [62, 2], [67, 2],
      [64, 1], [64, 1], [64, 2],
      [64, 1], [64, 1], [64, 2],
      [64, 1], [67, 1], [60, 1.5], [62, 0.5],
      [64, 4],
      [65, 1], [65, 1], [65, 1.5], [65, 0.5],
      [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5],
      [67, 1], [67, 1], [65, 1], [62, 1],
      [60, 3], [null, 1]
    ]
  },
  floorEdgeBrightness: 0.29,
  floorVignetteStart: 5.0,
  floorVignetteEnd: 11.2,

  // Thông số mới: Không gian phòng, Cực quang, Hộp quà, Bokeh & Tuyết
  enableAurora: true,         // Bật/tắt cực quang (Aurora Borealis) ngoài cửa sổ
  outdoorSnowCount: 200,      // Số hạt tuyết rơi chậm bên ngoài mặt kính cửa sổ
  snowCount: 70,              // Bụi sáng/hạt tuyết mờ cực nhẹ lơ lửng trong phòng
  bokehCount: 24,             // Số lượng hạt bokeh ánh sáng mờ tạo chiều sâu ống kính

  giftCount: 9,               // Số lượng hộp quà 3D quanh gốc cây trên thảm (7-10 hộp)
  giftAppearTime: 2.25,       // Thời điểm hộp quà bắt đầu nảy lên sau khi tán dưới hoàn thiện
  giftStagger: 0.14,          // Độ trễ nối tiếp giữa các hộp quà
  giftGrowDuration: 0.54,     // Thời lượng nảy nhẹ của từng hộp quà

  livingRoom: {
    width: 19.6,
    frontWallZ: -6.8,
    backWallZ: 12.2,
    ceilingY: 8.5,
    album: {
      title: 'Album 2026',
      introTitle: 'Album 2026',
      introText: 'Một năm khép lại bằng những khoảnh khắc bình dị. Mong rằng mỗi lần mở trang, ta lại tìm thấy chút ấm áp của những ngày đã qua.',
      outroTitle: 'Hẹn những mùa vui tiếp theo',
      outroText: 'Cảm ơn vì đã cùng nhau lưu giữ một năm thật đẹp. Chặng đường phía trước vẫn còn nhiều điều đáng mong chờ.',
    },
    safe: {
      directions: [1, -1, 1],
      sequentialStages: false,
      strictDirection: false,
      initialValues: [0, 0, 0],
      hint: '',
      topItem: 'scroll',
      bottomItem: 'album'
    }
  },

  // Thông số chữ chúc mừng
  greeting: {
    enabled: false,
    text: 'Merry Christmas',
    appearTime: 7.65,         // Bắt đầu hiện dần khi cây vừa thắp sáng xong (~7.5-8s)
    fadeInDuration: 1.15,     // Thời gian hiện dần + nổi nhẹ lên
    holdDuration: 3.10,       // Thời gian giữ trên màn hình (2.5-3.5s)
    fadeOutDuration: 1.35     // Thời gian mờ dần trả lại khung hình sạch
  },

  // Bảng màu chủ đạo
  colors: {
    roomAmbientDark: '#09080c',
    fog: '#0b0a0e',

    woodDark: '#1c1009',
    woodMid: '#2b190e',
    woodWarmBounce: '#ffb658',

    rugBurgundy: '#5d131a',
    rugCream: '#d8c098',
    rugGold: '#c79746',

    trunkDark: '#3d1808',
    trunkMid: '#682f15',
    trunkLight: '#8a4322',

    needleInner: '#04170c',
    needleMid: '#0e3a1f',
    needleOuter: '#1b552d',
    needleTip: '#2e723b',

    lightCore: '#fff3c4',
    lightAmber: '#ff9d1c',
    lightDeep: '#e65c00',

    cometCore: '#fffbe8',
    cometGold: '#ffad24',

    ornamentRed: ['#d81423', '#ed1e2e', '#b80c19'],
    ornamentGold: ['#eeb43e', '#fad06c', '#d69524'],
    ornamentCap: '#dfa842',

    giftBoxes: [
      { box: '#a3121d', ribbon: '#eab348' }, // Đỏ ruby đậm + ruy-băng vàng đồng
      { box: '#123d23', ribbon: '#eab348' }, // Xanh thông đậm + ruy-băng vàng đồng
      { box: '#cf9b3c', ribbon: '#9e101a' }, // Vàng champagne + ruy-băng đỏ ruby
      { box: '#870e17', ribbon: '#f2d399' }, // Đỏ rượu vang + ruy-băng kem vàng
      { box: '#17482b', ribbon: '#c71825' }  // Xanh thông rừng + ruy-băng đỏ tươi
    ],

    starGold: '#ffd34e',
    starEmissive: '#ff9d1a'
  }
};

export const TWO_PI = Math.PI * 2;
