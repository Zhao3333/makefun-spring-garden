import { CROP_ORDER } from './crops.js';
import { CANVAS_H, CANVAS_W, hitTestCanvas } from './renderer.js';

export function bindGardenInput(canvas, state, audio) {
  function canvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  }

  let dragKind = null;
  let lastDragPlot = -1;
  let dragStep = 0;

  function triggerOutcomeSound(res, step = 0) {
    if (!res || !res.ok) return;
    if (res.kind === 'water' || res.kind === 'refill') audio.playWater(step);
    else if (res.kind === 'plant' || res.kind === 'compost') audio.playPlant(step);
    else if (res.kind === 'harvest') audio.playHarvest(step);
  }

  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = canvasCoords(event);
    const hit = hitTestCanvas(x, y);
    const nextPlot = hit.kind === 'plot' ? hit.index : -1;
    const nextBarrel = hit.kind === 'barrel';
    if (nextPlot !== state.hoveredPlot || nextBarrel !== state.hoverBarrel) {
      state.hoveredPlot = nextPlot;
      state.hoverBarrel = nextBarrel;
      state.notify();
    }
    // Smooth click-and-drag watering, sowing, or harvesting locked to initial stroke intent
    if (dragKind && nextPlot >= 0 && nextPlot !== lastDragPlot) {
      lastDragPlot = nextPlot;
      const plot = state.plots[nextPlot];
      let res = null;
      if (dragKind === 'harvest' && plot.cropId && plot.stage >= 3) res = state.harvestPlot(nextPlot);
      else if (dragKind === 'water' && (!plot.cropId || plot.stage < 3)) res = state.waterPlot(nextPlot);
      else if (dragKind === 'plant' && plot.cropId === null) res = state.plantSeed(nextPlot, state.selectedSeed);
      if (res && res.ok) {
        dragStep += 1;
        triggerOutcomeSound(res, dragStep);
      }
    }
  });

  window.addEventListener('pointerup', () => {
    dragKind = null;
    lastDragPlot = -1;
    dragStep = 0;
  });

  canvas.addEventListener('pointerleave', () => {
    if (state.hoveredPlot !== -1 || state.hoverBarrel) {
      state.hoveredPlot = -1;
      state.hoverBarrel = false;
      state.notify();
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    canvas.focus({ preventScroll: true });
    const { x, y } = canvasCoords(event);
    const hit = hitTestCanvas(x, y);
    if (hit.kind === 'barrel') {
      triggerOutcomeSound(state.refillCan());
    } else if (hit.kind === 'plot') {
      const res = state.interactPlot(hit.index);
      triggerOutcomeSound(res, 0);
      if (res && res.ok && ['water', 'plant', 'harvest'].includes(res.kind)) {
        dragKind = res.kind;
        lastDragPlot = hit.index;
        dragStep = 0;
      }
    }
  });

  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      state.cycleSeed(event.deltaY > 0 ? 1 : -1);
    },
    { passive: false }
  );

  window.addEventListener('keydown', (event) => {
    const dialog = document.getElementById('almanac-dialog');
    if (dialog && dialog.open) {
      if (event.key.toLowerCase() === 'h') {
        event.preventDefault();
        dialog.close();
      }
      return;
    }

    const key = event.key.toLowerCase();
    if (key === 'arrowleft' || key === 'a') {
      event.preventDefault();
      state.moveSelection(-1, 0);
    } else if (key === 'arrowright' || key === 'd') {
      event.preventDefault();
      state.moveSelection(1, 0);
    } else if (key === 'arrowup' || key === 'w') {
      event.preventDefault();
      state.moveSelection(0, -1);
    } else if (key === 'arrowdown' || key === 's') {
      event.preventDefault();
      state.moveSelection(0, 1);
    } else if (key === ' ' || key === 'enter') {
      if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
      event.preventDefault();
      triggerOutcomeSound(state.interactPlot(state.selectedPlot));
    } else if (key === '1') {
      state.setTool('water');
    } else if (key === '2') {
      state.setTool('tend');
    } else if (key === '3') {
      state.setTool('compost');
    } else if (key >= '4' && key <= '9') {
      const idx = Number(key) - 4;
      if (CROP_ORDER[idx]) state.setSeed(CROP_ORDER[idx]);
    } else if (key === 'q') {
      state.cycleSeed(-1);
    } else if (key === 'e') {
      state.cycleSeed(1);
    } else if (key === 'r') {
      triggerOutcomeSound(state.refillCan());
    } else if (key === 'n') {
      state.advanceDay();
      audio.playNextDay();
    } else if (key === 'm') {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      state.notify();
    } else if (key === 'b') {
      const res = state.buyUpgrade('beehive');
      if (res.ok) audio.playHarvest();
    } else if (key === 'g') {
      const res = state.buyUpgrade('drip');
      if (res.ok) audio.playWater();
    } else if (key === 'h') {
      if (dialog && !dialog.open) dialog.showModal();
    }
  });
}
