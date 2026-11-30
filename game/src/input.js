// Keyboard + mouse input with edge detection, plus a virtual pad the demo AI
// and the headless playtest drive through (no real keys needed).

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();   // keys pressed since last endFrame()
    this.mouse = { x: 640, y: 300, down: false, clicked: false };
    this.virtual = { keys: new Set(), mouse: null, click: false };
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
    };
    this._onKeyUp = (e) => this.held.delete(e.code);
    this._onMouseMove = (e) => {
      const r = this.canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (this.canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (this.canvas.height / r.height);
    };
    this._onMouseDown = (e) => {
      this._onMouseMove(e);
      this.mouse.down = true; this.mouse.clicked = true;
    };
    this._onMouseUp = () => { this.mouse.down = false; };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  // Test/demo hook: pretend keys are held, or move the mouse + click.
  setVirtual(keys, mouse, click) {
    this.virtual.keys = new Set(keys || []);
    if (mouse) this.virtual.mouse = mouse;
    if (click) this.virtual.click = true;
  }
  clearVirtual() {
    this.virtual.keys = new Set();
    this.virtual.mouse = null;
    this.virtual.click = false;
  }

  isDown(code) { return this.held.has(code) || this.virtual.keys.has(code); }
  wasPressed(code) { return this.pressed.has(code) || this.virtual.keys.has(code); }
  aim() { return this.virtual.mouse || this.mouse; }
  aimClicked() {
    const c = this.mouse.clicked || this.virtual.click;
    this.mouse.clicked = false; this.virtual.click = false;
    return c;
  }
  endFrame() { this.pressed.clear(); }
  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
  }
}
