import { SoundEngine } from './audio.js';
import { GardenState } from './gardenState.js';
import { GardenHud } from './hud.js';
import { bindGardenInput } from './input.js';
import { GardenRenderer } from './renderer.js';

function bootGame() {
  const canvas = document.getElementById('garden-canvas');
  const state = new GardenState();
  const audio = new SoundEngine();
  const renderer = new GardenRenderer(canvas);
  const hud = new GardenHud(state, audio);

  state.subscribe(() => hud.sync());
  bindGardenInput(canvas, state, audio);

  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    if (state.canAnim.active) {
      state.canAnim.timer += dt;
      if (state.canAnim.timer >= state.canAnim.duration) {
        state.canAnim.active = false;
      }
    }

    if (state.dayTransition.active) {
      state.dayTransition.timer += dt;
      if (state.dayTransition.timer >= state.dayTransition.duration) {
        state.dayTransition.active = false;
      }
    }

    if (state.banner && !state.bannerPaused) {
      state.banner.age += dt;
      if (state.banner.age >= state.banner.duration) {
        state.banner = null;
        hud.syncBanner();
      }
    }

    for (let i = state.effects.length - 1; i >= 0; i--) {
      state.effects[i].age += dt;
      if (state.effects[i].age >= state.effects[i].duration) {
        state.effects.splice(i, 1);
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      state.particles[i].age += dt;
      if (state.particles[i].age >= state.particles[i].duration) {
        state.particles.splice(i, 1);
      }
    }

    renderer.render(state, dt);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

bootGame();
