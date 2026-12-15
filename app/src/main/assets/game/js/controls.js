/* Chirpy Dash — Multi-Touch Sliding Thumb + Keyboard Input Controller */
(() => {
  const CG = (window.ChirpyGame = window.ChirpyGame || {});

  class InputController {
    constructor(engine, dom) {
      this.engine = engine;
      this.dom = dom;
      this.dpadTouchIds = new Set();
      this.jumpTouchIds = new Set();
      this.throwTouchIds = new Set();
      this.mouseDpadDown = false;
      this.keys = new Set();

      this._bindTouchControls();
      this._bindKeyboard();
    }

    _updateDpadFromClientX(clientX) {
      const rect = this.dom.dpadZone.getBoundingClientRect();
      const midX = rect.left + rect.width * 0.5;
      const isLeft = clientX < midX;
      this._setDpadVisual(isLeft, !isLeft);
      this.engine.setControl('left', isLeft);
      this.engine.setControl('right', !isLeft);
    }

    _setDpadVisual(leftActive, rightActive) {
      this.dom.btnLeft.classList.toggle('active', leftActive);
      this.dom.btnRight.classList.toggle('active', rightActive);
    }

    _clearDpad() {
      this._setDpadVisual(false, false);
      this.engine.setControl('left', false);
      this.engine.setControl('right', false);
    }

    _bindTouchControls() {
      const { dpadZone, btnJump, btnThrow } = this.dom;

      // --- Sliding Left/Right D-Pad (Touch) ---
      const syncDpadTouches = (e) => {
        e.preventDefault();
        CG.Audio.unlock();
        let activeTouch = null;
        for (let i = 0; i < e.touches.length; i++) {
          const t = e.touches[i];
          if (this.dpadTouchIds.has(t.identifier)) {
            activeTouch = t;
          }
        }
        if (activeTouch) {
          this._updateDpadFromClientX(activeTouch.clientX);
        } else {
          this._clearDpad();
        }
      };

      dpadZone.addEventListener('touchstart', (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          this.dpadTouchIds.add(e.changedTouches[i].identifier);
        }
        syncDpadTouches(e);
      }, { passive: false });

      dpadZone.addEventListener('touchmove', (e) => {
        syncDpadTouches(e);
      }, { passive: false });

      const endDpadTouch = (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          this.dpadTouchIds.delete(e.changedTouches[i].identifier);
        }
        syncDpadTouches(e);
      };
      dpadZone.addEventListener('touchend', endDpadTouch, { passive: false });
      dpadZone.addEventListener('touchcancel', endDpadTouch, { passive: false });

      // Mouse fallback for desktop browser testing
      dpadZone.addEventListener('mousedown', (e) => {
        e.preventDefault();
        CG.Audio.unlock();
        this.mouseDpadDown = true;
        this._updateDpadFromClientX(e.clientX);
      });
      window.addEventListener('mousemove', (e) => {
        if (this.mouseDpadDown) this._updateDpadFromClientX(e.clientX);
      });
      window.addEventListener('mouseup', () => {
        if (this.mouseDpadDown) {
          this.mouseDpadDown = false;
          this._clearDpad();
        }
      });

      // --- Jump Button (Independent Multi-Touch) ---
      const setJump = (pressed) => {
        btnJump.classList.toggle('active', pressed);
        this.engine.setControl('jump', pressed);
      };

      btnJump.addEventListener('touchstart', (e) => {
        e.preventDefault();
        CG.Audio.unlock();
        for (let i = 0; i < e.changedTouches.length; i++) {
          this.jumpTouchIds.add(e.changedTouches[i].identifier);
        }
        setJump(true);
      }, { passive: false });

      const endJump = (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          this.jumpTouchIds.delete(e.changedTouches[i].identifier);
        }
        if (this.jumpTouchIds.size === 0) setJump(false);
      };
      btnJump.addEventListener('touchend', endJump, { passive: false });
      btnJump.addEventListener('touchcancel', endJump, { passive: false });

      btnJump.addEventListener('mousedown', (e) => {
        e.preventDefault();
        CG.Audio.unlock();
        setJump(true);
      });
      btnJump.addEventListener('mouseup', () => setJump(false));
      btnJump.addEventListener('mouseleave', () => setJump(false));

      // --- Throw Button (Independent Multi-Touch) ---
      const setThrow = (pressed) => {
        btnThrow.classList.toggle('active', pressed);
        if (pressed) this.engine.setControl('throw', true);
      };

      btnThrow.addEventListener('touchstart', (e) => {
        e.preventDefault();
        CG.Audio.unlock();
        for (let i = 0; i < e.changedTouches.length; i++) {
          this.throwTouchIds.add(e.changedTouches[i].identifier);
        }
        setThrow(true);
      }, { passive: false });

      const endThrow = (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          this.throwTouchIds.delete(e.changedTouches[i].identifier);
        }
        if (this.throwTouchIds.size === 0) btnThrow.classList.remove('active');
      };
      btnThrow.addEventListener('touchend', endThrow, { passive: false });
      btnThrow.addEventListener('touchcancel', endThrow, { passive: false });

      btnThrow.addEventListener('mousedown', (e) => {
        e.preventDefault();
        CG.Audio.unlock();
        setThrow(true);
      });
      btnThrow.addEventListener('mouseup', () => btnThrow.classList.remove('active'));
      btnThrow.addEventListener('mouseleave', () => btnThrow.classList.remove('active'));
    }

    _bindKeyboard() {
      const syncArrows = () => {
        const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
        const right = this.keys.has('ArrowRight') || this.keys.has('KeyD');
        this.engine.setControl('left', left);
        this.engine.setControl('right', right);
        this._setDpadVisual(left, right);
      };

      window.addEventListener('keydown', (e) => {
        const code = e.code;
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
          e.preventDefault();
        }
        if (e.repeat) return;
        CG.Audio.unlock();
        this.keys.add(code);

        if (code === 'ArrowLeft' || code === 'KeyA' || code === 'ArrowRight' || code === 'KeyD') {
          syncArrows();
        } else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'KeyZ') {
          this.dom.btnJump.classList.add('active');
          this.engine.setControl('jump', true);
        } else if (code === 'KeyX' || code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE' || code === 'KeyK') {
          this.dom.btnThrow.classList.add('active');
          this.engine.setControl('throw', true);
        } else if (code === 'KeyP' || code === 'Escape') {
          if (CG.UI) CG.UI.handlePauseToggle();
        } else if (code === 'KeyM') {
          if (CG.UI) CG.UI.handleMuteToggle();
        }
      });

      window.addEventListener('keyup', (e) => {
        const code = e.code;
        this.keys.delete(code);
        if (code === 'ArrowLeft' || code === 'KeyA' || code === 'ArrowRight' || code === 'KeyD') {
          syncArrows();
        } else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'KeyZ') {
          this.dom.btnJump.classList.remove('active');
          this.engine.setControl('jump', false);
        } else if (code === 'KeyX' || code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE' || code === 'KeyK') {
          this.dom.btnThrow.classList.remove('active');
        }
      });
    }

    reset() {
      this.dpadTouchIds.clear();
      this.jumpTouchIds.clear();
      this.throwTouchIds.clear();
      this.mouseDpadDown = false;
      this.keys.clear();
      this._clearDpad();
      this.dom.btnJump.classList.remove('active');
      this.dom.btnThrow.classList.remove('active');
    }
  }

  CG.InputController = InputController;
})();
