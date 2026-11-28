// Everything the eye sees: the autumn farm, the cornfield, the
// kitchen, Pip the turkey, Farmer Bram, the knives and the ovens,
// the HUD, and the title, pause and end screens. All flat canvas
// shapes in one autumn palette, drawn from the world each frame.

import { ESCAPE_DISTANCE, FIELD, LIVES, PALETTE, STAGES } from './config.js';
import { FARMER_CHARGE, FARMER_SEARCH } from './farmer.js';
import { turkeyScreenX } from './turkey.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const HEART = '\u2665';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function metToPx(metres, cameraLeft) {
    return (metres - cameraLeft) * FIELD.pxPerMetre;
  }

  function drawSky(stage, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, stage.skyTop);
    sky.addColorStop(1, stage.sky);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // A low autumn sun in the yard and field, a cold moon in the kitchen.
    if (stage.name === 'Kitchen') {
      ctx.fillStyle = '#f5ecd7';
      ctx.beginPath();
      ctx.arc(1050, 110, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d8cba8';
      ctx.beginPath();
      ctx.arc(1036, 100, 9, 0, Math.PI * 2);
      ctx.arc(1062, 122, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const glow = ctx.createRadialGradient(1080, 120, 10, 1080, 120, 150);
      glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
      glow.addColorStop(1, 'rgba(255, 236, 170, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(900, 0, 380, 300);
      ctx.fillStyle = '#ffdf8a';
      ctx.beginPath();
      ctx.arc(1080, 120, 46, 0, Math.PI * 2);
      ctx.fill();
    }
    // Slow clouds.
    ctx.fillStyle = 'rgba(255, 244, 214, 0.75)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((time * 6 + i * 430) % 1500) - 120;
      const cy = 70 + i * 55;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 8, 52, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBackdrop(stage, cameraLeft) {
    // Far silhouettes, parallaxed: barn and silo in the yard, corn
    // rows in the field, a window and shelves in the kitchen.
    const shift = cameraLeft * 8;
    ctx.fillStyle = stage.name === 'Kitchen' ? '#3a2430' : '#7a4a2a';
    if (stage.name === 'Farmyard') {
      const bx = 300 - (shift % 900);
      ctx.fillRect(bx, 430, 180, 190);
      ctx.beginPath();
      ctx.moveTo(bx - 14, 432);
      ctx.lineTo(bx + 90, 360);
      ctx.lineTo(bx + 194, 432);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5a3a20';
      ctx.fillRect(bx + 70, 500, 40, 120);
      ctx.fillStyle = '#c9ced6';
      ctx.fillRect(bx + 210, 380, 60, 240);
      ctx.beginPath();
      ctx.arc(bx + 240, 380, 30, Math.PI, 0);
      ctx.fill();
    } else if (stage.name === 'Cornfield') {
      ctx.fillStyle = '#6a7a2e';
      for (let i = 0; i < 26; i += 1) {
        const x = ((i * 97 - shift) % 1400 + 1400) % 1400 - 60;
        ctx.beginPath();
        ctx.moveTo(x, 620);
        ctx.lineTo(x + 14, 480);
        ctx.lineTo(x + 28, 620);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#2e1a24';
      ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
      ctx.fillStyle = '#f5ecd7';
      ctx.fillRect(140, 120, 220, 180);
      ctx.fillStyle = '#8a5a7a';
      ctx.fillRect(150, 130, 200, 160);
      ctx.fillStyle = '#2e1a24';
      ctx.fillRect(240, 130, 12, 160);
      ctx.fillRect(150, 200, 200, 12);
      ctx.fillStyle = '#5a3a4a';
      ctx.fillRect(900, 180, 300, 16);
      ctx.fillRect(900, 260, 300, 16);
    }
    // Rolling hills.
    ctx.fillStyle = stage.name === 'Kitchen' ? '#241420' : '#a86a2e';
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.lineTo(x, FIELD.groundY - 60 - Math.sin((x + shift * 0.4) * 0.004) * 34);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
  }

  function drawGround(stage) {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // A dirt track the turkey runs along.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(0, FIELD.groundY + 26, FIELD.width, 34);
    if (stage.name === 'Kitchen') {
      ctx.fillStyle = '#6a4a52';
      for (let x = 0; x < FIELD.width; x += 64) {
        ctx.fillRect(x, FIELD.groundY + 8, 2, FIELD.height - FIELD.groundY - 8);
      }
    }
  }

  function drawTurkey(turkey, x, hidden, time) {
    const y = FIELD.groundY - turkey.height;
    const blink = turkey.invulnerable > 0 && Math.floor(time * 10) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    // Drawn 1.35x life size so she reads at a glance.
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.35, 1.35);
    ctx.translate(-x, -y);
    const legSwing = Math.sin(turkey.runCycle) * (turkey.onGround ? 10 : 0);
    ctx.strokeStyle = '#e8a33c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 6);
    ctx.lineTo(x - 8 + legSwing, y + 22);
    ctx.moveTo(x + 8, y - 6);
    ctx.lineTo(x + 8 - legSwing, y + 22);
    ctx.stroke();
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI * 0.78 + (i * Math.PI * 0.28) / 4;
      const tx = x - 14 + Math.cos(angle) * 30;
      const ty = y - 22 + Math.sin(angle) * 30;
      ctx.strokeStyle = PALETTE.tail[i % PALETTE.tail.length];
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(x - 12, y - 18);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
    // Body, wing, head.
    ctx.fillStyle = hidden ? '#6b3d22' : PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(x, y - 16, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(x - 4, y - 14, 16, 11, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(x + 20, y - 40, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(x + 28, y - 42);
    ctx.lineTo(x + 42, y - 38);
    ctx.lineTo(x + 28, y - 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(x + 26, y - 30, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1420';
    ctx.beginPath();
    ctx.arc(x + 23, y - 43, 2.4, 0, Math.PI * 2);
    ctx.fill();
    if (turkey.gobble > 0) {
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 20px ' + "'Trebuchet MS', sans-serif";
      ctx.fillText('GOBBLE!', x + 30, y - 62);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawFarmer(farmer, x, time) {
    const y = FIELD.groundY;
    // Drawn 1.35x life size so the chase reads at a glance.
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.35, 1.35);
    ctx.translate(-x, -y);
    const swing = Math.sin(farmer.runCycle) * 12;
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 46);
    ctx.lineTo(x - 6 + swing, y);
    ctx.moveTo(x + 6, y - 46);
    ctx.lineTo(x + 6 - swing, y);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(x - 16, y - 88, 32, 46);
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(x - 16, y - 58, 32, 18);
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(x + 2, y - 100, 13, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(x + 2, y - 108, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 8, y - 124, 20, 16);
    // Pitchfork in the far hand.
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 16, y - 80);
    ctx.lineTo(x + 30, y - 140);
    ctx.stroke();
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 30 + i * 6, y - 140);
      ctx.lineTo(x + 30 + i * 6, y - 158);
      ctx.stroke();
    }
    if (farmer.shouting > 0) {
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 22px ' + "'Trebuchet MS', sans-serif";
      ctx.fillText('HEY! GET BACK HERE!', x - 60, y - 170);
    }
    ctx.restore();
  }

  function drawKnife(knife, x, time) {
    const y = FIELD.groundY - knife.height * FIELD.pxPerMetre;
    const spin = time * 9;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-22, -5);
    ctx.lineTo(14, -5);
    ctx.lineTo(24, 0);
    ctx.lineTo(14, 5);
    ctx.lineTo(-22, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-34, -5, 12, 10);
    ctx.restore();
  }

  function drawPumpkin(x) {
    ctx.fillStyle = PALETTE.pumpkin;
    ctx.beginPath();
    ctx.ellipse(x, FIELD.groundY - 16, 22, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85a1a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 8, FIELD.groundY - 30);
    ctx.quadraticCurveTo(x - 6, FIELD.groundY - 8, x - 8, FIELD.groundY - 2);
    ctx.moveTo(x + 8, FIELD.groundY - 30);
    ctx.quadraticCurveTo(x + 6, FIELD.groundY - 8, x + 8, FIELD.groundY - 2);
    ctx.stroke();
    ctx.fillStyle = '#3d7a2e';
    ctx.fillRect(x - 3, FIELD.groundY - 38, 6, 10);
  }

  function drawCornCob(cob, x) {
    const y = FIELD.groundY - cob.height;
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 12);
    ctx.lineTo(x - 16, y + 26);
    ctx.lineTo(x - 2, y + 18);
    ctx.closePath();
    ctx.moveTo(x + 8, y + 12);
    ctx.lineTo(x + 16, y + 26);
    ctx.lineTo(x + 2, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = cob.golden ? '#ffe066' : PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(x, y, 9, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c98f2e';
    ctx.lineWidth = 1;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 5, y - 12);
      ctx.lineTo(x + i * 5, y + 12);
      ctx.stroke();
    }
  }

  function drawCover(cover, x, front) {
    if (cover.kind === 'hay') {
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.ellipse(x, FIELD.groundY - (front ? 26 : 34), 44, 34, 0, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#c9a13a';
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * 14, FIELD.groundY - 58);
        ctx.lineTo(x + i * 14 + 6, FIELD.groundY - 30);
        ctx.stroke();
      }
    } else if (cover.kind === 'cornwall') {
      ctx.fillStyle = '#5a7a2e';
      for (let i = -2; i <= 2; i += 1) {
        const sx = x + i * 18;
        ctx.beginPath();
        ctx.moveTo(sx - 8, FIELD.groundY);
        ctx.lineTo(sx, FIELD.groundY - 96);
        ctx.lineTo(sx + 8, FIELD.groundY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = PALETTE.corn;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.ellipse(x + i * 22, FIELD.groundY - 60, 7, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#7a4a3a';
      ctx.fillRect(x - 44, FIELD.groundY - 58, 88, 58);
      ctx.fillStyle = '#e8dcc8';
      ctx.fillRect(x - 44, FIELD.groundY - 62, 88, 8);
    }
  }

  function drawOven(oven, x, time) {
    const flicker = 0.7 + Math.sin(time * 11 + x) * 0.3;
    ctx.fillStyle = PALETTE.oven;
    ctx.fillRect(x - 50, FIELD.groundY - 92, 100, 92);
    ctx.fillStyle = `rgba(255, 122, 42, ${0.55 + flicker * 0.35})`;
    ctx.fillRect(x - 34, FIELD.groundY - 70, 68, 56);
    ctx.fillStyle = '#1d1420';
    ctx.fillRect(x - 26, FIELD.groundY - 60, 52, 8);
    ctx.fillRect(x - 26, FIELD.groundY - 40, 52, 8);
    ctx.fillStyle = '#ffdf8a';
    ctx.font = 'bold 16px ' + "'Trebuchet MS', sans-serif";
    ctx.fillText('OVEN!', x - 24, FIELD.groundY - 102);
  }

  function drawPendulum(pendulum, x, time) {
    const angle = Math.sin(pendulum.phase) * 0.85;
    const pivotY = 120;
    const length = 300;
    const bx = x + Math.sin(angle) * length;
    const by = pivotY + Math.cos(angle) * length;
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, pivotY);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(angle + 0.5);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-8, -34);
    ctx.lineTo(8, -34);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawObstacle(obstacle, x) {
    if (obstacle.kind === 'fence') {
      ctx.strokeStyle = '#8a6a3a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x - 16, FIELD.groundY);
      ctx.lineTo(x - 16, FIELD.groundY - 42);
      ctx.moveTo(x + 16, FIELD.groundY);
      ctx.lineTo(x + 16, FIELD.groundY - 42);
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x - 22, FIELD.groundY - 16);
      ctx.lineTo(x + 22, FIELD.groundY - 16);
      ctx.moveTo(x - 22, FIELD.groundY - 34);
      ctx.lineTo(x + 22, FIELD.groundY - 34);
      ctx.stroke();
    } else if (obstacle.kind === 'bale') {
      ctx.fillStyle = '#d9b45a';
      ctx.beginPath();
      ctx.arc(x, FIELD.groundY - 26, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b89a3a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, FIELD.groundY - 26, 18, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#7a4a3a';
      ctx.fillRect(x - 26, FIELD.groundY - 46, 52, 46);
      ctx.fillStyle = '#e8dcc8';
      ctx.fillRect(x - 26, FIELD.groundY - 50, 52, 7);
    }
  }

  function drawHud(state, stage) {
    // One dark panel holds every meter, so no label ever sits on the sky.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 108);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 108);
    ctx.lineTo(FIELD.width, 108);
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 26px ' + "'Trebuchet MS', sans-serif";
    ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + state.score, 20, 42);
    ctx.fillText(Math.floor(state.turkey.distance) + ' m', 260, 42);
    ctx.font = 'bold 22px ' + "'Trebuchet MS', sans-serif";
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(stage.name.toUpperCase() + '  •  ' + Math.floor((state.turkey.distance / ESCAPE_DISTANCE) * 100) + '% TO FREEDOM', 470, 40);
    // Lives as hearts.
    ctx.fillStyle = PALETTE.danger;
    ctx.font = '30px ' + "'Trebuchet MS', sans-serif";
    let hearts = '';
    for (let i = 0; i < LIVES; i += 1) hearts += i < state.lives ? HEART + ' ' : '· ';
    ctx.fillText(hearts, 940, 42);
    // Suspicion meter: how close Farmer Bram is to charging.
    const suspicion = state.farmer.suspicion;
    ctx.fillStyle = '#3a2a20';
    ctx.fillRect(20, 76, 220, 14);
    ctx.fillStyle = suspicion > 0.7 ? PALETTE.danger : '#f2a541';
    ctx.fillRect(20, 76, 220 * suspicion, 14);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px ' + "'Trebuchet MS', sans-serif";
    ctx.fillText(suspicion > 0.7 ? 'FARMER SEES YOU — HIDE!' : 'FARMER SUSPICION', 250, 88);
    // Dash meter.
    const dashReady = 1 - Math.max(0, state.turkey.dashReady) / 3;
    ctx.fillStyle = '#3a2a20';
    ctx.fillRect(1040, 76, 220, 14);
    ctx.fillStyle = PALETTE.good;
    ctx.fillRect(1040, 76, 220 * dashReady, 14);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'right';
    ctx.fillText(dashReady >= 1 ? 'DASH READY (Shift)' : 'DASH…', 1030, 88);
    ctx.textAlign = 'left';
    // Hints.
    ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
    ctx.font = '16px ' + "'Trebuchet MS', sans-serif";
    ctx.fillText('Space jump  •  ↓ hide in hay  •  Shift dash  •  P pause  •  M mute', 20, FIELD.height - 14);
  }

  function drawPanel(title, lines, accent) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(290, 170, 700, 380);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(290, 170, 700, 380);
    ctx.fillStyle = accent;
    ctx.font = 'bold 54px ' + "'Trebuchet MS', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(title, 640, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '24px ' + "'Trebuchet MS', sans-serif";
    let y = 310;
    for (let i = 0; i < lines.length; i += 1) {
      ctx.fillText(lines[i], 640, y);
      y += 38;
    }
    ctx.textAlign = 'left';
  }

  function drawTitle(world, best, time) {
    const state = world.state;
    const cameraLeft = Math.max(-6, state.turkey.distance - 13);
    drawSky(STAGES[0], time);
    drawBackdrop(STAGES[0], cameraLeft);
    drawGround(STAGES[0]);
    // Pip pecks at the ground while Bram stomps in the distance.
    const turkey = { ...state.turkey, height: 0, runCycle: time * 2, invulnerable: 0, gobble: 0 };
    drawTurkey(turkey, 380, false, time);
    drawFarmer({ ...state.farmer, runCycle: time * 6, shouting: 0 }, 1080, time);
    ctx.fillStyle = 'rgba(20, 12, 8, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.font = 'bold 92px ' + "'Trebuchet MS', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText('GOBBLE DASH', 640, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px ' + "'Trebuchet MS', sans-serif";
    ctx.fillText('The Great Turkey Escape', 640, 240);
    ctx.font = '22px ' + "'Trebuchet MS', sans-serif";
    ctx.fillText('Thanksgiving is coming. Farmer Bram has the oven on.', 640, 300);
    ctx.fillText('Run, jump, hide — and do not end up as dinner.', 640, 332);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '20px ' + "'Trebuchet MS', sans-serif";
    ctx.fillText('Space / click — jump      ↓ — hide in hay & corn      Shift — dash', 640, 420);
    ctx.fillText('← → — pace yourself      P — pause      M — mute', 640, 452);
    if (best > 0) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 22px ' + "'Trebuchet MS', sans-serif";
      ctx.fillText('Best escape: ' + best + ' points', 640, 500);
    }
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 30px ' + "'Trebuchet MS', sans-serif";
    ctx.fillText(Math.floor(time * 1.4) % 2 === 0 ? '▶  PRESS ENTER OR CLICK TO RUN' : 'PRESS ENTER OR CLICK TO RUN', 640, 580);
    ctx.textAlign = 'left';
  }

  function drawPlay(world, time) {
    const state = world.state;
    const layout = world.layout;
    const stage = STAGES[state.stage];
    const cameraLeft = Math.max(-6, state.turkey.distance - 13);
    drawSky(stage, time);
    drawBackdrop(stage, cameraLeft);
    drawGround(stage);
    const px = (m) => metToPx(m, cameraLeft);
    // Covers behind the runners.
    for (let i = 0; i < layout.covers.length; i += 1) {
      const cover = layout.covers[i];
      const x = px(cover.at);
      if (x < -120 || x > FIELD.width + 120) continue;
      drawCover(cover, x, false);
    }
    for (let i = 0; i < layout.obstacles.length; i += 1) {
      const obstacle = layout.obstacles[i];
      const x = px(obstacle.at);
      if (x < -120 || x > FIELD.width + 120) continue;
      drawObstacle(obstacle, x);
    }
    for (let i = 0; i < layout.ovens.length; i += 1) {
      const oven = layout.ovens[i];
      const x = px(oven.at);
      if (x < -160 || x > FIELD.width + 160) continue;
      drawOven(oven, x, time);
    }
    for (let i = 0; i < layout.pendulums.length; i += 1) {
      const pendulum = layout.pendulums[i];
      const x = px(pendulum.at);
      if (x < -120 || x > FIELD.width + 120) continue;
      drawPendulum(pendulum, x, time);
    }
    for (let i = 0; i < layout.corn.length; i += 1) {
      const cob = layout.corn[i];
      if (cob.taken) continue;
      const x = px(cob.at);
      if (x < -40 || x > FIELD.width + 40) continue;
      drawCornCob(cob, x);
    }
    for (let i = 0; i < state.pumpkins.length; i += 1) {
      const pumpkin = state.pumpkins[i];
      const x = px(pumpkin.at);
      if (x < -60 || x > FIELD.width + 60) continue;
      drawPumpkin(x);
    }
    // Incoming knives, with a warning glint at the edge first.
    for (let i = 0; i < state.knives.length; i += 1) {
      const knife = state.knives[i];
      const x = px(knife.at);
      if (knife.warn > 0) {
        ctx.fillStyle = PALETTE.danger;
        ctx.font = 'bold 30px ' + "'Trebuchet MS', sans-serif";
        ctx.fillText('!', FIELD.width - 40, FIELD.groundY - knife.height * FIELD.pxPerMetre - 10);
      } else if (x > -60 && x < FIELD.width + 60) {
        drawKnife(knife, x, time);
      }
    }
    // The farmer, then Pip, then the cover front when she hides.
    const farmerX = px(state.farmer.distance);
    if (farmerX > -120 && farmerX < FIELD.width + 120) drawFarmer(state.farmer, farmerX, time);
    const turkeyX = turkeyScreenX(state.turkey, cameraLeft);
    if (state.turkey.hidden && state.nearCover) {
      drawTurkey(state.turkey, turkeyX, true, time);
      drawCover(state.nearCover, px(state.nearCover.at), true);
    } else {
      drawTurkey(state.turkey, turkeyX, false, time);
    }
    // Feather burst after a hit.
    for (let i = 0; i < state.turkey.feathers.length; i += 1) {
      const feather = state.turkey.feathers[i];
      ctx.fillStyle = '#e8e2d4';
      ctx.beginPath();
      ctx.ellipse(px(feather.x), feather.y, feather.size, feather.size / 2, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // The forest gate at the end of the run.
    if (state.turkey.distance > ESCAPE_DISTANCE - 90) {
      const gateX = px(ESCAPE_DISTANCE);
      ctx.fillStyle = '#2e5a2e';
      ctx.fillRect(gateX - 8, FIELD.groundY - 190, 16, 190);
      ctx.fillRect(gateX - 70, FIELD.groundY - 190, 140, 20);
      ctx.fillStyle = PALETTE.good;
      ctx.font = 'bold 26px ' + "'Trebuchet MS', sans-serif";
      ctx.textAlign = 'center';
      ctx.fillText('FREEDOM →', gateX, FIELD.groundY - 210);
      ctx.textAlign = 'left';
    }
    if (state.spotted) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = 'bold 34px ' + "'Trebuchet MS', sans-serif";
      ctx.textAlign = 'center';
      ctx.fillText('SPOTTED!', 640, 140);
      ctx.textAlign = 'left';
    }
    drawHud(state, stage);
  }

  /** The forest past the gate: morning light, tall pines, Pip free. */
  function drawForest(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, '#bfe3f0');
    sky.addColorStop(1, '#e8f3d8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    const glow = ctx.createRadialGradient(1080, 120, 10, 1080, 120, 150);
    glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
    glow.addColorStop(1, 'rgba(255, 236, 170, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(900, 0, 380, 300);
    ctx.fillStyle = '#ffdf8a';
    ctx.beginPath();
    ctx.arc(1080, 120, 46, 0, Math.PI * 2);
    ctx.fill();
    // Pine silhouettes along the horizon.
    ctx.fillStyle = '#3d6b35';
    for (let i = 0; i < 14; i += 1) {
      const x = i * 98 - 20;
      const h = 130 + ((i * 37) % 70);
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY);
      ctx.lineTo(x + 30, FIELD.groundY - h);
      ctx.lineTo(x + 60, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
    }
    // Grass and a dirt path to the gate.
    ctx.fillStyle = '#5a8a3c';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = '#7ab54e';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.beginPath();
    ctx.moveTo(1000, FIELD.groundY + 10);
    ctx.lineTo(1180, FIELD.groundY + 10);
    ctx.lineTo(1280, FIELD.height);
    ctx.lineTo(900, FIELD.height);
    ctx.closePath();
    ctx.fill();
    // Two big pines framing the scene.
    ctx.fillStyle = '#2e5a2e';
    ctx.fillRect(60, FIELD.groundY - 260, 26, 260);
    ctx.beginPath();
    ctx.moveTo(20, FIELD.groundY - 200);
    ctx.lineTo(73, FIELD.groundY - 420);
    ctx.lineTo(126, FIELD.groundY - 200);
    ctx.closePath();
    ctx.fill();
    // The forest gate she ran through, standing open.
    ctx.fillStyle = '#2e5a2e';
    ctx.fillRect(1100, FIELD.groundY - 190, 16, 190);
    ctx.fillRect(1224, FIELD.groundY - 190, 16, 190);
    ctx.fillRect(1092, FIELD.groundY - 190, 156, 20);
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 26px ' + "'Trebuchet MS', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText('FREEDOM →', 1166, FIELD.groundY - 210);
    ctx.textAlign = 'left';
    // Pip, free, at the left of the panel.
    drawTurkey({ height: 0, onGround: true, runCycle: 0, invulnerable: 0, gobble: 0, feathers: [] }, 150, false, time);
  }

  function drawOver(world, best) {
    const state = world.state;
    if (state.escaped) {
      drawForest(0);
      drawPanel('ESCAPED!', [
        'Pip made it to the forest — no Thanksgiving dinner this year!',
        'Score: ' + state.score + '   •   Time: ' + state.time.toFixed(1) + 's',
        'Corn eaten: ' + state.cornScore + ' points   •   Best: ' + Math.max(best, state.score),
        '',
        'Press Enter or click to run again.',
      ], PALETTE.good);
    } else {
      drawPanel('CAUGHT!', [
        'Farmer Bram got her. The oven was already warm…',
        'Score: ' + state.score + '   •   Distance: ' + Math.floor(state.turkey.distance) + ' m of ' + ESCAPE_DISTANCE + ' m',
        'Best: ' + Math.max(best, state.score),
        '',
        'Press Enter or click to try again.',
      ], PALETTE.danger);
    }
  }

  return {
    draw(world, screen, best, time) {
      ctx.clearRect(0, 0, FIELD.width, FIELD.height);
      ctx.textAlign = 'left';
      if (screen === SCREEN_TITLE) drawTitle(world, best, time);
      else if (screen === SCREEN_PLAY) drawPlay(world, time);
      else if (screen === SCREEN_PAUSED) {
        drawPlay(world, time);
        drawPanel('PAUSED', ['Press P or Enter to keep running.'], PALETTE.panelEdge);
      } else drawOver(world, best);
    },
  };
}
