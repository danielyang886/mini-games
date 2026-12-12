import { arcade, draw, say } from "../arcade.js";
arcade((c, score, end) => {
  const floors = [[110, 180]],
    palette = ["#ff876a", "#ffdb74", "#86e6cf", "#cbb4ff"];
  let x = 0,
    w = 180,
    dir = 1,
    streak = 0,
    speed = 125 + draw(45);
  function block(left, y, width, i) {
    c.fillStyle = "#29203e";
    c.fillRect(left, y, width, 29);
    c.fillStyle = palette[i % 4];
    c.fillRect(left + 2, y + 2, width - 4, 25);
    c.fillStyle = "#fff9ed";
    for (let k = 9; k < width - 15; k += 24)
      c.fillRect(left + k, y + 7, 10, 12);
  }
  function paint() {
    c.fillStyle = "#99dcff";
    c.fillRect(0, 0, 400, 400);
    c.fillStyle = "#fff9ed";
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.ellipse((i * 137 + 54) % 400, 45 + i * 79, 48, 14, 0, 0, 7);
      c.fill();
    }
    const visible = floors.slice(-10);
    visible.forEach(([l, width], i) =>
      block(l, 371 - i * 29, width, floors.length - visible.length + i),
    );
    block(x, 371 - visible.length * 29, w, floors.length);
  }
  return {
    paint,
    tick(dt) {
      x += dir * speed * dt;
      if (x < 0 || x + w > 400) {
        dir *= -1;
        x = Math.max(0, Math.min(x, 400 - w));
      }
    },
    move() {
      const [left] = floors.at(-1),
        delta = Math.abs(left - x);
      streak = delta <= 6 ? streak + 1 : 0;
      if (streak) x = left;
      else {
        w -= delta;
        x = Math.max(left, x);
      }
      if (w < 5) {
        paint();
        end("楼层滑落", "Missed the tower");
        return;
      }
      score(floors.length);
      if (streak === 3) {
        w = Math.min(180, w + 30);
        x = Math.min(400 - w, Math.max(0, x - 15));
        streak = 0;
        say(
          "加宽！ · " + floors.length + " 层",
          "Wider! · Floor " + floors.length,
        );
      } else
        say(
          (streak ? "完美 × " + streak + " · " : "") + floors.length + " 层",
          (streak ? "Perfect × " + streak + " · " : "") +
            "Floor " +
            floors.length,
        );
      floors.push([x, w]);
      speed = Math.min(360, speed + 8 + draw(12));
      dir = draw(2) ? 1 : -1;
      x = dir === 1 ? 0 : 400 - w;
    },
  };
});
