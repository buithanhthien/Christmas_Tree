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

  ambience: {
    masterVolume: 0.55,
    fadeInSeconds: 1.4,
    fadeOutSeconds: 0.30,
    baseFireWeight: 0.86,
    baseWindWeight: 0.14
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
