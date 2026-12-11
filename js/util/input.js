define(function () {
    const keycodes = {
        left: {"KeyA": true, "ArrowLeft": true},
        right: {"KeyD": true, "ArrowRight": true},
        up: {"KeyW": true, "ArrowUp": true},
        down: {"KeyD": true, "ArrowDown": true},
    };
    const keys = {};
    const axis = {
        horizontal: 0, // 0: no input;  1: right;  -1: left.
        vertical: 0, // 0: no input;  1: down;  -1: up.
    };

    const keyEvents = (function () {
        function onKey(e, flag) {
            if (keycodes.left[e.code]) {
                axis.horizontal = flag ? -1 : 0;
            }
            if (keycodes.right[e.code]) {
                axis.horizontal = flag ? 1 : 0;
            }
            if (keycodes.up[e.code]) {
                axis.vertical = flag ? -1 : 0;
            }
            if (keycodes.down[e.code]) {
                axis.vertical = flag ? 1 : 0;
            }
            if (!e.repeat) {
                keys[e.code] = flag;
            }
        }

        return {
            down: function (e) {
                onKey(e, true);
            },
            up: function (e) {
                onKey(e, false);
            }
        };
    })();

    const touchEvents = (function () {
        // Radius of wheel, used to determine the level of input horizontal/vertical
        // axis (decimal between -1 and 1).
        // const wheelRadius = Math.round(window.innerWidth * 0.16);
        const wheelRadius = 50;

        // Set the position of wheel when touch starts.
        let wheel = null;
        let touchIdentifier = null;

        function pointFromTouch(touch) {
            return {x: touch.clientX, y: touch.clientY};
        }

        function isOnCanvas(touch, canvas) {
            const bounds = canvas.getBoundingClientRect();
            return touch.clientX >= bounds.left &&
                touch.clientX <= bounds.right &&
                touch.clientY >= bounds.top &&
                touch.clientY <= bounds.bottom;
        }

        function deltaToAxis(delta) {
            let k = Math.abs(delta) / wheelRadius;
            if (k > 1) {
                k = 1;
            }
            return k * Math.sign(delta);
        }

        function clearAxis() {
            axis.horizontal = 0;
            axis.vertical = 0;
        }

        return {
            // Set the position of wheel when touch starts.
            start: function (e) {
                if (wheel) {
                    return;
                }
                const touch = Array.from(e.changedTouches).find(function (touch) {
                    return isOnCanvas(touch, e.currentTarget);
                });
                if (!touch) {
                    return;
                }
                wheel = pointFromTouch(touch);
                touchIdentifier = touch.identifier;
                clearAxis();
            },
            // Clear the position of wheel when touch ends.
            end: function (e) {
                const endedTouch = Array.from(e.changedTouches).some(function (touch) {
                    return touch.identifier === touchIdentifier;
                });
                if (!endedTouch) {
                    return;
                }
                wheel = null;
                touchIdentifier = null;
                clearAxis();
            },
            // Calculate how the user is steering the wheel.
            move: function (e) {
                if (!wheel) {
                    return;
                }
                const touch = Array.from(e.touches).find(function (touch) {
                    return touch.identifier === touchIdentifier;
                });
                if (!touch || !isOnCanvas(touch, e.currentTarget)) {
                    clearAxis();
                    return;
                }
                const point = pointFromTouch(touch);
                const delta = {
                    x: point.x - wheel.x,
                    y: point.y - wheel.y,
                };
                axis.horizontal = deltaToAxis(delta.x);
                axis.vertical = deltaToAxis(delta.y);
            },
            bind: function (canvas) {
                canvas.addEventListener("touchstart", this.start);
                canvas.addEventListener("touchmove", this.move);
                canvas.addEventListener("touchend", this.end);
                canvas.addEventListener("touchcancel", this.end);
            },
        };
    })();

    document.addEventListener("keydown", keyEvents.down);
    document.addEventListener("keyup", keyEvents.up);
    return {
        bindTouchEvents: function (canvas) {
            touchEvents.bind(canvas);
        },

        // Check whether there has been a Space key pressed.
        onSpace: function () {
            return this.onKey("Space");
        },

        onKey: function (code) {
            if (keys[code]) {
                keys[code] = false;
                return true;
            }
            return false;
        },

        // Axis value between -1 and 1, a negative value indicates left input,
        // a positive value indicates right input, while a zero value indicates
        // no input at all.
        horizontalAxis: function () {
            return axis.horizontal;
        },

        // Axis value between -1 and 1, a negative value indicates up input,
        // a positive value indicates down input, while a zero value indicates
        // no input at all.
        verticalAxis: function () {
            return axis.vertical;
        }
    }
});
