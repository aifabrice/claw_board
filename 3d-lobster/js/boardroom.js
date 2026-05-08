import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";

/** 六席：姓名 + 头顶分工文案 */
const LOBSTER_ROSTER = [
  { name: "钳总", role: "选题智能体" },
  { name: "螯总", role: "用户洞察智能体" },
  { name: "莫提", role: "内容生成智能体" },
  { name: "平奇", role: "数据分析智能体" },
  { name: "壳壳", role: "质量把控智能体" },
  { name: "小螯", role: "总控智能体" },
];

function attachHeadLabel(inner, headLiftY, roster) {
  const div = document.createElement("div");
  div.className = "lobster-head-label";
  div.innerHTML = `<div class="lbl-name">${roster.name}</div><div class="lbl-role">${roster.role}</div>`;
  const label = new CSS2DObject(div);
  label.position.set(0, headLiftY, 0);
  inner.add(label);
}

/**
 * 参考 OpenClaw 官方吉祥物：大红圆球身体、黑眼+青色瞳孔、头顶短触角、两侧小圆螯、底部短腿。
 * 本地坐标：五官在 -Z；Object3D.lookAt 让 +Z 指向目标，故 root 在 lookAt 后 rotateY(π) 让脸朝圆桌。
 */
function createMascotLobster(hueShift = 0) {
  const inner = new THREE.Group();

  // 参考用户给的吉祥物红色（偏暖红），只做极轻微色差避免“复制粘贴感”。
  const red = new THREE.Color(0xe84b52).offsetHSL(hueShift * 0.01, 0, 0);
  const matBody = new THREE.MeshStandardMaterial({
    color: red,
    roughness: 0.42,
    metalness: 0.08,
  });
  const matEye = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.28,
    metalness: 0.03,
  });
  const matPupil = new THREE.MeshStandardMaterial({
    color: 0x05070b,
    roughness: 0.2,
    metalness: 0.02,
  });
  const matPupilCore = new THREE.MeshBasicMaterial({ color: 0x000000 });

  const r = 0.52;
  const body = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 40), matBody);
  body.castShadow = true;
  inner.add(body);

  const eyeY = 0.17 * r;
  const eyeX = 0.32 * r;
  const eyeZ = -0.78 * r;
  const eyeR = 0.2 * r;
  const hiMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 36, 32), matEye);
    eye.position.set(side * eyeX, eyeY, eyeZ);
    inner.add(eye);

    const px = eye.position.x;
    const py = eye.position.y;
    const pz = eyeZ - eyeR * 0.32;

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(eyeR * 0.66, 24, 20),
      matPupil
    );
    pupil.position.set(px, py, pz - 0.015);
    pupil.renderOrder = 2;
    inner.add(pupil);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(eyeR * 0.3, 16, 14),
      matPupilCore
    );
    core.position.set(px, py, pz - 0.02);
    core.renderOrder = 3;
    inner.add(core);

    const hi = new THREE.Mesh(
      new THREE.SphereGeometry(eyeR * 0.22, 14, 12),
      hiMat
    );
    hi.position.set(px, py + eyeR * 0.36, eyeZ - eyeR * 0.58);
    hi.renderOrder = 4;
    inner.add(hi);
    const hi2 = new THREE.Mesh(
      new THREE.SphereGeometry(eyeR * 0.1, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xe0ffff })
    );
    hi2.position.set(px, py + eyeR * 0.22, eyeZ - eyeR * 0.62);
    hi2.renderOrder = 2;
    inner.add(hi2);
  });

  const antMat = matBody.clone();
  [-1, 1].forEach((side) => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(side * 0.12 * r, 0.85 * r, -0.15 * r),
      new THREE.Vector3(side * 0.45 * r, 1.15 * r, -0.05 * r),
      new THREE.Vector3(side * 0.55 * r, 1.05 * r, 0.12 * r)
    );
    const ant = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 10, 0.028 * (r / 0.52), 8, false),
      antMat
    );
    inner.add(ant);
  });

  [-1, 1].forEach((side) => {
    const claw = new THREE.Mesh(
      new THREE.SphereGeometry(0.11 * (r / 0.52), 20, 16),
      matBody
    );
    claw.scale.set(1, 1.15, 0.95);
    claw.position.set(side * 1.05 * r, -0.05 * r, -0.12 * r);
    claw.castShadow = true;
    inner.add(claw);
  });

  // 两只脚：加长并拉开，保证视觉上清晰可见
  [-1, 1].forEach((side) => {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.12 * (r / 0.52), 0.2 * (r / 0.52), 0.1 * (r / 0.52)),
      matBody
    );
    leg.position.set(side * 0.28 * r, -0.84 * r, -0.04 * r);
    leg.castShadow = true;
    inner.add(leg);
  });

  inner.userData.idlePhase = Math.random() * Math.PI * 2;
  return inner;
}

function makeWoodTexture() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const grd = ctx.createLinearGradient(0, 0, size, size);
  grd.addColorStop(0, "#6b4c3a");
  grd.addColorStop(0.5, "#8b6914");
  grd.addColorStop(1, "#5c4033");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 120; i++) {
    const y = Math.random() * size;
    ctx.strokeStyle = `rgba(30,18,10,${0.04 + Math.random() * 0.1})`;
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath();
    let py = y;
    for (let x = 0; x < size; x += 6) {
      py += Math.sin(x * 0.02 + i) * 1.2 + (Math.random() - 0.5) * 1.5;
      ctx.lineTo(x, py);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeWoodRoughnessTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = 180 + Math.random() * 75;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = n;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function makePptGrowthTexture() {
  const W = 1600;
  const H = 900;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f8fbff";
  ctx.fillRect(0, 0, W, H);

  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, "rgba(59,130,246,0.06)");
  bgGrad.addColorStop(1, "rgba(16,185,129,0.04)");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#0f172a";
  ctx.font = "700 58px DM Sans, PingFang SC, Microsoft YaHei, sans-serif";
  ctx.fillText("2026 Q2 业务增长汇报", 86, 98);

  ctx.fillStyle = "#475569";
  ctx.font = "400 28px DM Sans, PingFang SC, Microsoft YaHei, sans-serif";
  ctx.fillText("核心指标持续上升，营收与转化率双增长", 86, 146);

  const chartX = 86;
  const chartY = 200;
  const chartW = 1000;
  const chartH = 560;

  ctx.strokeStyle = "rgba(100,116,139,0.25)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 5; i++) {
    const y = chartY + (i / 5) * chartH;
    ctx.beginPath();
    ctx.moveTo(chartX, y);
    ctx.lineTo(chartX + chartW, y);
    ctx.stroke();
  }
  for (let i = 0; i <= 6; i++) {
    const x = chartX + (i / 6) * chartW;
    ctx.beginPath();
    ctx.moveTo(x, chartY);
    ctx.lineTo(x, chartY + chartH);
    ctx.stroke();
  }

  const points = [
    [0.04, 0.82],
    [0.18, 0.73],
    [0.33, 0.68],
    [0.5, 0.58],
    [0.68, 0.43],
    [0.84, 0.32],
    [0.96, 0.2],
  ].map(([x, y]) => [chartX + x * chartW, chartY + y * chartH]);

  ctx.beginPath();
  ctx.moveTo(points[0][0], chartY + chartH);
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.lineTo(points[points.length - 1][0], chartY + chartH);
  ctx.closePath();
  const areaGrad = ctx.createLinearGradient(0, chartY, 0, chartY + chartH);
  areaGrad.addColorStop(0, "rgba(37,99,235,0.26)");
  areaGrad.addColorStop(1, "rgba(37,99,235,0.03)");
  ctx.fillStyle = areaGrad;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.strokeStyle = "#2563eb";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();

  points.forEach(([x, y], i) => {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2563eb";
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = "#334155";
    ctx.font = "600 22px DM Sans, PingFang SC, Microsoft YaHei, sans-serif";
    ctx.fillText(`M${i + 1}`, x - 16, chartY + chartH + 42);
  });

  const bars = [32, 40, 48, 59, 71];
  const bx = 1168;
  const by = 280;
  const bw = 58;
  const gap = 34;
  const maxH = 320;
  ctx.fillStyle = "#0f172a";
  ctx.font = "700 32px DM Sans, PingFang SC, Microsoft YaHei, sans-serif";
  ctx.fillText("营收同比", 1158, 240);
  bars.forEach((v, i) => {
    const h = (v / 80) * maxH;
    const x = bx + i * (bw + gap);
    const y = by + (maxH - h);
    ctx.fillStyle = `rgba(14,165,233,${0.45 + i * 0.1})`;
    ctx.fillRect(x, y, bw, h);
    ctx.fillStyle = "#1e293b";
    ctx.font = "600 21px DM Sans, PingFang SC, Microsoft YaHei, sans-serif";
    ctx.fillText(`${v}%`, x + 4, y - 10);
  });

  ctx.fillStyle = "#16a34a";
  ctx.font = "700 46px DM Sans, PingFang SC, Microsoft YaHei, sans-serif";
  ctx.fillText("+37.8%", 1160, 700);
  ctx.fillStyle = "#475569";
  ctx.font = "400 24px DM Sans, PingFang SC, Microsoft YaHei, sans-serif";
  ctx.fillText("季度复合增长率", 1162, 740);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** 长方形董事会桌：纯色深色、薄桌面、中央立柱 */
function createBoardTable(tableLength, tableWidth) {
  const g = new THREE.Group();
  const tableTopMat = new THREE.MeshStandardMaterial({
    color: 0x23262d,
    roughness: 0.62,
    metalness: 0.16,
  });
  const tableBodyMat = tableTopMat.clone();
  tableBodyMat.color = new THREE.Color(0x1b1e24);
  tableBodyMat.roughness = 0.68;

  const topH = 0.038;
  const topSurfaceY = 0.76;
  const topY = topSurfaceY - topH * 0.5;

  const top = new THREE.Mesh(
    new THREE.BoxGeometry(tableLength, topH, tableWidth),
    tableTopMat
  );
  top.position.y = topY;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const tableBottomY = topSurfaceY - topH;
  const pedTop = tableWidth * 0.12;
  const pedBot = tableWidth * 0.18;
  const pedH = 0.72;
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(pedTop, pedBot, pedH, 48),
    tableBodyMat
  );
  pedestal.position.y = tableBottomY - pedH * 0.5;
  pedestal.castShadow = true;
  g.add(pedestal);

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x3d2a1f,
    roughness: 0.55,
    metalness: 0.18,
  });
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(pedBot * 1.6, pedBot * 1.8, 0.06, 40),
    baseMat
  );
  base.position.y = 0.03;
  base.castShadow = true;
  g.add(base);

  return g;
}

/**
 * 椅背靠外（朝墙一侧）、座面朝向圆桌。
 * lookAt 圆桌后，+Z 指向桌心；靠背在 local +Z，座面朝 -Z，人朝内坐。
 */
/**
 * 白天、超高层俯视：本层高于周边楼群，远景为海岸线与海面；建筑为日光反射，无夜景灯光。
 */
function makeCitySkylineTexture() {
  const W = 2048;
  const H = 1280;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  let seed = 42;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };

  const skyG = ctx.createLinearGradient(0, 0, 0, H * 0.5);
  skyG.addColorStop(0, "#6ec8ff");
  skyG.addColorStop(0.35, "#a8dcff");
  skyG.addColorStop(0.65, "#d4ecff");
  skyG.addColorStop(1, "#e8f4fc");
  ctx.fillStyle = skyG;
  ctx.fillRect(0, 0, W, H * 0.46);

  const sunG = ctx.createRadialGradient(W * 0.78, H * 0.12, 4, W * 0.78, H * 0.12, 120);
  sunG.addColorStop(0, "rgba(255,255,245,0.95)");
  sunG.addColorStop(0.2, "rgba(255,250,220,0.35)");
  sunG.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sunG;
  ctx.beginPath();
  ctx.arc(W * 0.78, H * 0.12, 110, 0, Math.PI * 2);
  ctx.fill();

  for (let c = 0; c < 14; c++) {
    const cx = rnd() * W;
    const cy = rnd() * H * 0.38;
    const cr = 40 + rnd() * 90;
    ctx.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.35})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, cr, cr * 0.55, rnd() * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const horizonY = H * 0.44;
  ctx.fillStyle = "rgba(200, 215, 230, 0.35)";
  ctx.fillRect(0, horizonY - H * 0.06, W, H * 0.06);

  for (let i = 0; i < 55; i++) {
    const bw = 25 + rnd() * 70;
    const bh = H * (0.04 + rnd() * 0.12);
    const bx = rnd() * W - 20;
    const by = horizonY - bh - rnd() * H * 0.05;
    ctx.fillStyle = `rgba(${150 + rnd() * 40},${165 + rnd() * 35},${185 + rnd() * 30},0.65)`;
    ctx.fillRect(bx, by, bw, bh);
  }

  const coastY = horizonY + H * 0.012;
  ctx.fillStyle = "#e8dcc8";
  ctx.fillRect(0, coastY, W, H * 0.018);

  const seaY = coastY + H * 0.018;
  const seaG = ctx.createLinearGradient(0, seaY, 0, H);
  seaG.addColorStop(0, "#7ec8e8");
  seaG.addColorStop(0.25, "#4aa3c8");
  seaG.addColorStop(0.55, "#2d8eb8");
  seaG.addColorStop(1, "#1a6a8a");
  ctx.fillStyle = seaG;
  ctx.fillRect(0, seaY, W, H - seaY);

  for (let s = 0; s < 80; s++) {
    const sx = rnd() * W;
    const sy = seaY + rnd() * (H - seaY);
    ctx.strokeStyle = `rgba(255,255,255,${0.08 + rnd() * 0.12})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 8 + rnd() * 20, sy + 2);
    ctx.stroke();
  }

  const roofStart = H * 0.5;
  ctx.fillStyle = "rgba(195, 208, 220, 0.25)";
  ctx.fillRect(0, roofStart, W, H - roofStart);

  for (let i = 0; i < 52; i++) {
    const bw = 55 + rnd() * 200;
    const bh = H * (0.08 + rnd() * 0.32);
    const bx = rnd() * (W + 120) - 60;
    const by = H - bh;
    const shade = 200 + rnd() * 45;
    ctx.fillStyle = `rgba(${shade},${shade + 8},${shade + 12},0.94)`;
    ctx.fillRect(bx, by, bw, bh);

    const cols = Math.max(3, Math.floor(bw / 12));
    const rows = Math.max(2, Math.floor(bh / 14));
    for (let ry = 0; ry < rows; ry++) {
      for (let cx = 0; cx < cols; cx++) {
        if (rnd() > 0.22) {
          ctx.fillStyle =
            rnd() > 0.5
              ? "rgba(210,230,255,0.5)"
              : "rgba(100,125,155,0.22)";
          ctx.fillRect(
            bx + cx * (bw / cols) + 1,
            by + ry * (bh / rows) + 1,
            bw / cols - 2,
            bh / rows - 2
          );
        }
      }
    }
  }

  ctx.strokeStyle = "rgba(70,90,115,0.15)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 25; i++) {
    const x1 = rnd() * W;
    const y1 = roofStart + rnd() * (H - roofStart);
    const x2 = x1 + (rnd() - 0.5) * 200;
    const y2 = y1 + (rnd() - 0.5) * 80;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(55,65,80,0.35)";
  ctx.fillRect(0, H - 8, W, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function applyRealCityTexture(material) {
  const cityPhotoUrls = [
    // 用户指定：深圳湾白天海景图（失败回退到程序化白天海岸线）
    "https://bpic.588ku.com/video_library/cover/25/04/17/bcd17eb19f3f4ad3ef3b26739d23e3fe_snapshot_t0.jpg",
  ];

  const loader = new THREE.TextureLoader();
  loader.crossOrigin = "anonymous";

  let idx = 0;
  const tryLoad = () => {
    if (idx >= cityPhotoUrls.length) return;
    const url = cityPhotoUrls[idx++];
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        material.map = tex;
        material.needsUpdate = true;
      },
      undefined,
      () => {
        tryLoad();
      }
    );
  };

  tryLoad();
}

function createChairAt(wx, wz) {
  const g = new THREE.Group();
  const fabric = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.68,
    metalness: 0.07,
  });
  const fabricDark = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.75,
    metalness: 0.05,
  });
  const metal = new THREE.MeshStandardMaterial({
    color: 0xa8b0bc,
    roughness: 0.32,
    metalness: 0.72,
  });

  const seatTh = 0.09;
  const seatCy = 0.44;
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, seatTh, 0.56),
    fabric
  );
  seat.position.y = seatCy;
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);

  const back = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.62, 0.09),
    fabricDark
  );
  back.position.set(0, seatCy + seatTh * 0.5 + 0.31, -0.28);
  back.castShadow = true;
  g.add(back);

  const armL = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.22, 0.45),
    fabric
  );
  armL.position.set(-0.34, seatCy + 0.12, 0.04);
  g.add(armL);
  const armR = armL.clone();
  armR.position.x = 0.34;
  g.add(armR);

  const legH = 0.5;
  const legY = legH * 0.5;
  for (const [x, z] of [
    [-0.22, 0.2],
    [0.22, 0.2],
    [-0.22, -0.2],
    [0.22, -0.2],
  ]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.04, legH, 10),
      metal
    );
    leg.position.set(x, legY, z);
    leg.castShadow = true;
    g.add(leg);
  }

  g.position.set(wx, 0, wz);
  // 只做水平朝向，避免椅子产生俯仰倾斜
  g.lookAt(0, 0, 0);
  return g;
}

function createMeetingRoom(roomWidth, roomDepth, wallH) {
  const g = new THREE.Group();
  const halfX = roomWidth * 0.5;
  const halfZ = roomDepth * 0.5;

  const floorCanvas = document.createElement("canvas");
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fctx = floorCanvas.getContext("2d");
  const fgrd = fctx.createLinearGradient(0, 0, 512, 512);
  fgrd.addColorStop(0, "#9aa3b2");
  fgrd.addColorStop(1, "#6b7280");
  fctx.fillStyle = fgrd;
  fctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 4) {
    fctx.strokeStyle = `rgba(40,45,55,${0.04 + (y % 8) * 0.01})`;
    fctx.beginPath();
    fctx.moveTo(0, y);
    fctx.lineTo(512, y);
    fctx.stroke();
  }
  for (let i = 0; i < 4000; i++) {
    fctx.fillStyle = `rgba(55,60,72,${Math.random() * 0.06})`;
    fctx.fillRect(Math.random() * 512, Math.random() * 512, 1, 1);
  }
  const floorTex = new THREE.CanvasTexture(floorCanvas);
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(8, 8);
  floorTex.colorSpace = THREE.SRGBColorSpace;

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomWidth, roomDepth),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.82,
      metalness: 0.04,
      color: 0xc5cad4,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);

  const wallPaint = new THREE.MeshStandardMaterial({
    color: 0xd8dce6,
    roughness: 0.88,
    metalness: 0.02,
  });
  const wainscotMat = new THREE.MeshStandardMaterial({
    color: 0xb8c0d0,
    roughness: 0.75,
    metalness: 0.08,
  });
  const baseboardMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.55,
    metalness: 0.22,
  });
  const metalCurtain = new THREE.MeshStandardMaterial({
    color: 0xc8d0dc,
    roughness: 0.28,
    metalness: 0.78,
  });

  const doorW = 1.15;
  const doorH = 2.35;
  const zf = halfZ;

  const cityTex = makeCitySkylineTexture();
  const cityBackMat = new THREE.MeshBasicMaterial({ map: cityTex });
  const cityBack = new THREE.Mesh(
    new THREE.PlaneGeometry(roomWidth + 0.5, wallH + 0.4),
    cityBackMat
  );
  cityBack.position.set(0, wallH * 0.5, -halfZ - 0.42);
  g.add(cityBack);
  applyRealCityTexture(cityBackMat);

  const curtainGlass = new THREE.MeshPhysicalMaterial({
    color: 0xe8f4ff,
    metalness: 0.02,
    roughness: 0.06,
    transmission: 0.9,
    thickness: 0.25,
    transparent: true,
    ior: 1.45,
  });
  const glassPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(roomWidth - 0.28, wallH - 0.28),
    curtainGlass
  );
  glassPanel.position.set(0, wallH * 0.5 + 0.06, -halfZ + 0.1);
  g.add(glassPanel);

  const mullionW = 0.065;
  const mullionD = 0.09;
  const bayCount = 7;
  for (let i = 0; i <= bayCount; i++) {
    const x = -halfX + (i / bayCount) * roomWidth;
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(mullionW, wallH - 0.15, mullionD),
      metalCurtain
    );
    m.position.set(x, wallH * 0.5, -halfZ + 0.08);
    m.castShadow = true;
    g.add(m);
  }
  for (const y of [1.05, wallH * 0.52, wallH - 0.32]) {
    const tr = new THREE.Mesh(
      new THREE.BoxGeometry(roomWidth - 0.12, 0.055, 0.07),
      metalCurtain
    );
    tr.position.set(0, y, -halfZ + 0.08);
    g.add(tr);
  }

  const headTrack = new THREE.Mesh(
    new THREE.BoxGeometry(roomWidth - 0.1, 0.14, 0.12),
    metalCurtain
  );
  headTrack.position.set(0, wallH - 0.05, -halfZ + 0.09);
  g.add(headTrack);

  const tvFrameMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.3,
    metalness: 0.45,
  });
  const tvScreenMat = new THREE.MeshStandardMaterial({
    color: 0xeff6ff,
    map: makePptGrowthTexture(),
    roughness: 0.72,
    metalness: 0.05,
    emissive: 0xdbeafe,
    emissiveIntensity: 0.22,
  });
  const tvW = 5.8;
  const tvH = 3.15;
  const tvDepth = 0.12;
  const tvY = wallH * 0.56;
  const tvGroup = new THREE.Group();
  tvGroup.position.set(halfX - 0.1, tvY, 0);
  tvGroup.rotation.y = -Math.PI / 2;

  const tvBody = new THREE.Mesh(
    new THREE.BoxGeometry(tvW + 0.18, tvH + 0.18, tvDepth),
    tvFrameMat
  );
  tvBody.castShadow = true;
  tvGroup.add(tvBody);

  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(tvW, tvH),
    tvScreenMat
  );
  tvScreen.position.z = tvDepth * 0.52;
  tvGroup.add(tvScreen);

  g.add(tvGroup);

  const wainH = 1.05;
  const sideWallL = new THREE.Mesh(
    new THREE.PlaneGeometry(roomDepth, wallH),
    wallPaint
  );
  sideWallL.rotation.y = Math.PI / 2;
  sideWallL.position.set(-halfX, wallH * 0.5, 0);
  sideWallL.receiveShadow = true;
  g.add(sideWallL);
  const wainL = new THREE.Mesh(
    new THREE.PlaneGeometry(roomDepth - 0.08, wainH),
    wainscotMat
  );
  wainL.rotation.y = Math.PI / 2;
  wainL.position.set(-halfX + 0.004, wainH * 0.5, 0);
  g.add(wainL);

  const sideWallR = new THREE.Mesh(
    new THREE.PlaneGeometry(roomDepth, wallH),
    wallPaint
  );
  sideWallR.rotation.y = -Math.PI / 2;
  sideWallR.position.set(halfX, wallH * 0.5, 0);
  sideWallR.receiveShadow = true;
  g.add(sideWallR);
  const wainR = new THREE.Mesh(
    new THREE.PlaneGeometry(roomDepth - 0.08, wainH),
    wainscotMat
  );
  wainR.rotation.y = -Math.PI / 2;
  wainR.position.set(halfX - 0.004, wainH * 0.5, 0);
  g.add(wainR);

  const fwLeftW = halfX - doorW * 0.5;
  const fw1 = new THREE.Mesh(
    new THREE.PlaneGeometry(fwLeftW, wallH),
    wallPaint
  );
  fw1.position.set(-halfX + fwLeftW * 0.5, wallH * 0.5, zf);
  fw1.receiveShadow = true;
  g.add(fw1);
  const fw2 = new THREE.Mesh(
    new THREE.PlaneGeometry(fwLeftW, wallH),
    wallPaint
  );
  fw2.position.set(halfX - fwLeftW * 0.5, wallH * 0.5, zf);
  g.add(fw2);
  const lintel = new THREE.Mesh(
    new THREE.PlaneGeometry(doorW, wallH - doorH),
    wallPaint
  );
  lintel.position.set(0, doorH + (wallH - doorH) * 0.5, zf);
  g.add(lintel);

  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x5c4a3a,
    roughness: 0.65,
    metalness: 0.05,
  });
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(doorW - 0.06, doorH - 0.06, 0.05),
    doorMat
  );
  door.position.set(0, doorH * 0.5, zf + 0.06);
  door.castShadow = true;
  g.add(door);
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.08, 12),
    new THREE.MeshStandardMaterial({
      color: 0xc0c8d0,
      metalness: 0.8,
      roughness: 0.25,
    })
  );
  handle.rotation.z = Math.PI / 2;
  handle.position.set(doorW * 0.25, doorH * 0.45, zf + 0.12);
  g.add(handle);

  const bbDepth = 0.06;
  const bbH = 0.11;
  const bbZ = new THREE.Mesh(
    new THREE.BoxGeometry(roomWidth - 0.1, bbH, bbDepth),
    baseboardMat
  );
  bbZ.position.set(0, bbH * 0.5, -halfZ + bbDepth * 0.5);
  g.add(bbZ);
  const bbZf = bbZ.clone();
  bbZf.position.set(0, bbH * 0.5, halfZ - bbDepth * 0.5);
  g.add(bbZf);
  const bbX = new THREE.Mesh(
    new THREE.BoxGeometry(bbDepth, bbH, roomDepth - 0.1),
    baseboardMat
  );
  bbX.position.set(-halfX + bbDepth * 0.5, bbH * 0.5, 0);
  g.add(bbX);
  const bbXr = bbX.clone();
  bbXr.position.set(halfX - bbDepth * 0.5, bbH * 0.5, 0);
  g.add(bbXr);

  const ceilMat = new THREE.MeshStandardMaterial({
    color: 0xf0f2f6,
    roughness: 0.94,
    metalness: 0.03,
  });
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(roomWidth, roomDepth),
    ceilMat
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = wallH + 0.15;
  ceiling.receiveShadow = true;
  g.add(ceiling);

  const coveMat = new THREE.MeshStandardMaterial({
    color: 0xfaf8f5,
    emissive: 0xfff4e6,
    emissiveIntensity: 0.45,
    roughness: 0.88,
    metalness: 0.05,
  });
  const spanX = roomWidth - 0.4;
  const spanZ = roomDepth - 0.4;
  const coveY = wallH - 0.08;
  const coveIn = 0.12;
  [
    { pos: [0, coveY, -halfZ + coveIn], size: [spanX, 0.14, 0.2] },
    { pos: [0, coveY, halfZ - coveIn], size: [spanX, 0.14, 0.2] },
    { pos: [-halfX + coveIn, coveY, 0], size: [0.2, 0.14, spanZ] },
    { pos: [halfX - coveIn, coveY, 0], size: [0.2, 0.14, spanZ] },
  ].forEach(({ pos, size }) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(...size), coveMat);
    c.position.set(pos[0], pos[1], pos[2]);
    g.add(c);
  });

  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff5e6,
    emissiveIntensity: 0.9,
    roughness: 0.35,
    metalness: 0.25,
  });
  for (let u = -1; u <= 1; u++) {
    for (let v = -1; v <= 1; v++) {
      if (Math.abs(u) + Math.abs(v) !== 2) continue;
      const pan = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.45, 0.06, 24),
        lightMat
      );
      pan.rotation.x = Math.PI / 2;
      pan.position.set(u * 3.6, wallH + 0.05, v * 3.6);
      g.add(pan);
    }
  }
  const centerPan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.65, 0.07, 32),
    lightMat
  );
  centerPan.rotation.x = Math.PI / 2;
  centerPan.position.set(0, wallH + 0.05, 0);
  g.add(centerPan);

  return g;
}

function init() {
  const wrap = document.getElementById("canvas-wrap");
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  wrap.appendChild(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.domElement.style.position = "absolute";
  labelRenderer.domElement.style.left = "0";
  labelRenderer.domElement.style.top = "0";
  labelRenderer.domElement.style.pointerEvents = "none";
  wrap.appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  const bg = 0xd4dce8;
  scene.background = new THREE.Color(bg);
  scene.fog = new THREE.FogExp2(bg, 0.0052);

  const camera = new THREE.PerspectiveCamera(
    46,
    window.innerWidth / window.innerHeight,
    0.1,
    200
  );
  camera.position.set(2.2, 4.6, 5.8);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.82, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 4;
  controls.maxDistance = 12;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI - 0.18;

  const ROOM_WIDTH = 16;
  const ROOM_DEPTH = 12;
  const WALL_H = 6.5;
  const roomHalfX = ROOM_WIDTH * 0.5;
  const roomHalfZ = ROOM_DEPTH * 0.5;
  const wallMargin = 0.5;
  const xMin = -roomHalfX + wallMargin;
  const xMax = roomHalfX - wallMargin;
  const zMin = -roomHalfZ + wallMargin;
  const zMax = roomHalfZ - wallMargin;
  const camYMin = 0.85;
  const camYMax = WALL_H + 0.14;
  const targetYMin = 0.35;
  const targetYMax = 3.0;

  function clampViewToRoom() {
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, xMin, xMax);
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, camYMin, camYMax);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, zMin, zMax);
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, xMin, xMax);
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, targetYMin, targetYMax);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, zMin, zMax);
  }
  const TABLE_LENGTH = 9.2;
  const TABLE_WIDTH = 2.8;

  const woodMap = makeWoodTexture();
  const roughMap = makeWoodRoughnessTexture();

  scene.add(createMeetingRoom(ROOM_WIDTH, ROOM_DEPTH, WALL_H));

  const table = createBoardTable(TABLE_LENGTH, TABLE_WIDTH);
  scene.add(table);

  const sideZ = TABLE_WIDTH * 0.5 + 1.0;
  const rowX = [-2.7, 0, 2.7];
  const seatPositions = [
    ...rowX.map((x) => ({ x, z: -sideZ })),
    ...rowX.map((x) => ({ x, z: sideZ })),
  ];
  const tvLookTarget = new THREE.Vector3(
    ROOM_WIDTH * 0.5 - 0.35,
    WALL_H * 0.56,
    0
  );
  const seatSurfaceY = 0.485;
  const lobsterR = 0.52;
  const lobsterRootY = seatSurfaceY + lobsterR;

  const lobsters = [];
  for (let i = 0; i < seatPositions.length; i++) {
    const { x: wx, z: wz } = seatPositions[i];

    scene.add(createChairAt(wx, wz));

    const hue = (i / 6) * 0.06 - 0.03;
    const inner = createMascotLobster(hue);
    inner.userData.idlePhase = i * 0.7;
    attachHeadLabel(inner, lobsterR + 0.58, LOBSTER_ROSTER[i]);

    const root = new THREE.Group();
    const toCenter = new THREE.Vector2(-wx, -wz).normalize();
    const seatForwardOffset = 0.34;
    root.position.set(
      wx + toCenter.x * seatForwardOffset,
      lobsterRootY,
      wz + toCenter.y * seatForwardOffset
    );
    root.lookAt(tvLookTarget);
    root.rotateY(Math.PI);
    root.add(inner);
    scene.add(root);
    lobsters.push({ root, inner });
  }

  scene.add(new THREE.AmbientLight(0xffffff, 0.55));

  const hemi = new THREE.HemisphereLight(0xfff5f0, 0xb8c4d8, 0.88);
  hemi.position.set(0, 1, 0);
  scene.add(hemi);

  const softKey = new THREE.DirectionalLight(0xfff5e6, 1.05);
  softKey.position.set(6, 16, 10);
  softKey.castShadow = true;
  softKey.shadow.mapSize.width = 2048;
  softKey.shadow.mapSize.height = 2048;
  softKey.shadow.camera.near = 0.5;
  softKey.shadow.camera.far = 55;
  softKey.shadow.camera.left = -18;
  softKey.shadow.camera.right = 18;
  softKey.shadow.camera.top = 18;
  softKey.shadow.camera.bottom = -18;
  softKey.shadow.bias = -0.0002;
  softKey.shadow.normalBias = 0.02;
  scene.add(softKey);

  const winSun = new THREE.DirectionalLight(0xd4e8ff, 0.55);
  winSun.position.set(-14, 5, 3);
  scene.add(winSun);

  const fillR = new THREE.DirectionalLight(0xffeedd, 0.32);
  fillR.position.set(10, 7, -6);
  scene.add(fillR);

  const overTable = new THREE.PointLight(0xffffff, 1.05, 48, 1.85);
  overTable.position.set(0, 9.2, 0);
  scene.add(overTable);

  const screenGlow = new THREE.PointLight(0xe8eef5, 0.9, 18, 1.5);
  screenGlow.position.set(ROOM_WIDTH * 0.5 - 1.0, WALL_H * 0.56, 0);
  scene.add(screenGlow);

  const cityFill = new THREE.DirectionalLight(0xb8d4f8, 0.42);
  cityFill.position.set(0, 8, -24);
  scene.add(cityFill);

  const bounce = new THREE.PointLight(0xc8d8e8, 0.4, 30, 2);
  bounce.position.set(0, 1.2, 0);
  scene.add(bounce);

  const clock = new THREE.Clock();
  const chatInput = document.getElementById("chat-input");
  const sendBtn = document.getElementById("send-btn");
  const chatStatus = document.getElementById("chat-status");
  let statusTimer = null;

  const showStatus = (text) => {
    if (!chatStatus) return;
    chatStatus.textContent = text;
    chatStatus.classList.add("show");
    if (statusTimer) window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => {
      chatStatus.classList.remove("show");
    }, 1700);
  };

  const sendMessage = () => {
    if (!chatInput) return;
    const value = chatInput.value.trim();
    if (!value) {
      showStatus("先输入一点内容再发送");
      return;
    }
    showStatus(`你说：${value}`);
    chatInput.value = "";
  };

  sendBtn?.addEventListener("click", sendMessage);
  chatInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendMessage();
  });

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    lobsters.forEach(({ inner }, i) => {
      const p = inner.userData.idlePhase;
      inner.position.y =
        Math.sin(t * 1.2 + p) * 0.028 + Math.sin(t * 2.1 + i) * 0.01;
      inner.rotation.z = Math.sin(t * 0.9 + p) * 0.06;
    });
    controls.update();
    clampViewToRoom();
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
  }
  animate();

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    labelRenderer.setSize(window.innerWidth, window.innerHeight);
  });
}

init();
