import { arcade, draw } from "../arcade.js";
arcade((c, score, end) => {
  const radii = [106, 161];
  let lane = 0,
    angle = 0,
    total = 0,
    count = 0;
  const gates = [];
  function spawn(at) {
    gates.push({ at, lane: draw(2), star: draw(3) === 0 });
  }
  spawn(2);
  spawn(4);
  spawn(6);
  function dot(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  function pos(a, l) {
    return [200 + Math.cos(a) * radii[l], 200 + Math.sin(a) * radii[l]];
  }
  function paint() {
    c.fillStyle = "#29203e";
    c.fillRect(0, 0, 400, 400);
    for (let i = 0; i < 65; i++)
      dot((i * 173) % 400, (i * i * 17) % 400, (i % 2) + 0.6, "#696085");
    for (const r of radii) {
      c.strokeStyle = "#8879a8";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(200, 200, r, 0, 7);
      c.stroke();
    }
    dot(200, 200, 56, "#7454bd");
    dot(189, 189, 43, "#9473df");
    c.textAlign = "center";
    c.fillStyle = "white";
    c.font = "bold 34px system-ui";
    c.fillText(total, 200, 211);
    for (const g of gates) {
      const [x, y] = pos(g.at, g.lane);
      if (g.star) {
        c.fillStyle = "#ffda64";
        c.fillText("✦", x, y + 12);
      } else {
        dot(x, y, 15, "#ff725c");
        dot(x - 5, y - 5, 5, "#aa3f52");
        dot(x + 6, y + 4, 4, "#aa3f52");
      }
    }
    for (let i = 8; i >= 0; i--)
      dot(...pos(angle - i * 0.031, lane), 11 - i, i ? "#56caba" : "#a0ffec");
  }
  return {
    paint,
    move() {
      lane = 1 - lane;
      paint();
    },
    tick(dt) {
      angle += dt * Math.min(3.5, 1.4 + count * 0.085);
      const g = gates[0];
      if (g.lane === lane && Math.abs(angle - g.at) * radii[lane] < 26) {
        if (!g.star) {
          paint();
          end("撞上陨石","Collision");
          return;
        }
        total += 2;
      } else if (angle < g.at + 0.25) return;
      gates.shift();
      count++;
      score(++total);
      spawn(gates.at(-1).at + 1.55 + draw(40) / 100);
    },
  };
});
