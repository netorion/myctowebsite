export function layout(w: number, h: number) {
  const mobile = (w <= 760 || w / h < 0.93) && !(h <= 540 && w > h)
  return {
    mobile,
    x: w * (mobile ? 0.626 : 0.501),
    y: h * (mobile ? 0.557 : 0.698),
    size: mobile ? Math.min(0.295 * w, 0.166 * h) : Math.min(w * 0.173, h * 0.265),
  }
}
