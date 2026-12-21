// Ngữ cảnh dùng chung (ctx) truyền vào các module dựng cảnh & tương tác
export function createAppContext(initial = {}) {
  return {
    ...initial
  };
}
