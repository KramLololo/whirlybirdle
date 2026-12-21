define(() => class Input {
    static inputTypes = {
        WASD: "wasdControls",
        ARROWS: "arrowControls",
        POINTER: null
    };

    // [-1; 0): left, 0: none, (0; 1]: right
    get horizontalAxis() {
        return this.axis.horizontal;
    }

    // [-1; 0): up, 0: none, (0; 1]: down
    get verticalAxis() {
        return this.axis.vertical; 
    }

    get isSpaceTapped() {
        return this.isKeyTapped("Space");
    }

    constructor(canvas, inputType) {
        this.canvas = canvas;
        this.tappedKeys = {};
        this.axis = {horizontal: 0, vertical: 0};
        this.pointerId = null;
        this.wheel = null;

        document.addEventListener("keydown", e => this.#onKey(e, true));
        document.addEventListener("keyup", e => this.#onKey(e, false));
        Input.#addMovementControls(this, inputType);
        canvas.addEventListener("pointerdown", this.#onPointerDown.bind(this));
        canvas.addEventListener("pointermove", this.#onPointerMove.bind(this));
        canvas.addEventListener("pointerup", this.#onPointerUp.bind(this));
        canvas.addEventListener("pointercancel", this.#onPointerUp.bind(this));
        canvas.addEventListener("lostpointercapture", this.#onPointerUp.bind(this));
    }
    static #addMovementControls(instance, inputType) {
        const controlKeys = {
            wasdControls: {
                KeyA: keyDown => instance.axis.horizontal = keyDown ? -1 : 0,
                KeyD: keyDown => instance.axis.horizontal = keyDown ? 1 : 0,
                KeyW: keyDown => instance.axis.vertical = keyDown ? -1 : 0,
                KeyS: keyDown => instance.axis.vertical = keyDown ? 1 : 0
            },
            arrowControls: {
                ArrowLeft: keyDown => instance.axis.horizontal = keyDown ? -1 : 0,
                ArrowRight: keyDown => instance.axis.horizontal = keyDown ? 1 : 0,
                ArrowUp: keyDown => instance.axis.vertical = keyDown ? -1 : 0,
                ArrowDown: keyDown => instance.axis.vertical = keyDown ? 1 : 0
            },
            null: null
        };

        if (!controlKeys[inputType]) {
            return;
        }

        document.addEventListener("keydown", e => controlKeys[inputType][e.code]?.(true));
        document.addEventListener("keyup", e => controlKeys[inputType][e.code]?.(false));
    }

    isKeyTapped(code) {
        if (this.tappedKeys[code]) {
            this.tappedKeys[code] = false;
            return true;
        }
        return false;
    }

    #onKey(e, keyDown) {
        if (!e.repeat) {
            this.tappedKeys[e.code] = keyDown;
        }
    }

    #onPointerDown(e) {
        if (this.pointerId !== null) {
            return;
        }

        e.preventDefault();

        this.pointerId = e.pointerId;
        this.wheel = {
            x: e.clientX,
            y: e.clientY
        };
        this.canvas.setPointerCapture(e.pointerId);
    }

    #onPointerMove(e) {
        if (!this.wheel || e.pointerId !== this.pointerId) {
            return;
        }

        e.preventDefault();

        this.axis.horizontal = Input.deltaToAxis(e.clientX - this.wheel.x);
        this.axis.vertical = Input.deltaToAxis(e.clientY - this.wheel.y);
    }
    static deltaToAxis(delta) {
        const wheelRadius = 50;
        return Math.sign(delta) * Math.min(Math.abs(delta) / wheelRadius, 1);
    }

    #onPointerUp(e) {
        if (e.pointerId !== this.pointerId) {
            return;
        }

        this.pointerId = null;
        this.wheel = null;
        this.axis.horizontal = 0;
        this.axis.vertical = 0;
    }
});
