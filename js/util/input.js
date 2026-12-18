define(function () {
    return function createInput(canvas) {
        const keycodes = {
            left: {"KeyA": true, "ArrowLeft": true},
            right: {"KeyD": true, "ArrowRight": true},
            up: {"KeyW": true, "ArrowUp": true},
            down: {"KeyD": true, "ArrowDown": true},
        };
        const keys = {};
        const keyboardAxis = {horizontal: 0, vertical: 0};
        const pointerAxis = {horizontal: 0, vertical: 0};
        const wheelRadius = 50;
        let pointerId = null;
        let wheel = null;

        function onKey(e, flag) {
            if (keycodes.left[e.code]) {
                keyboardAxis.horizontal = flag ? -1 : 0;
            }
            if (keycodes.right[e.code]) {
                keyboardAxis.horizontal = flag ? 1 : 0;
            }
            if (keycodes.up[e.code]) {
                keyboardAxis.vertical = flag ? -1 : 0;
            }
            if (keycodes.down[e.code]) {
                keyboardAxis.vertical = flag ? 1 : 0;
            }
            if (!e.repeat) {
                keys[e.code] = flag;
            }
        }

        function deltaToAxis(delta) {
            return Math.sign(delta) * Math.min(Math.abs(delta) / wheelRadius, 1);
        }

        function clearPointer() {
            pointerId = null;
            wheel = null;
            pointerAxis.horizontal = 0;
            pointerAxis.vertical = 0;
        }

        function onPointerDown(e) {
            if (pointerId !== null) {
                return;
            }
            e.preventDefault();
            pointerId = e.pointerId;
            wheel = {x: e.clientX, y: e.clientY};
            if (canvas.setPointerCapture) {
                canvas.setPointerCapture(pointerId);
            }
        }

        function onPointerMove(e) {
            if (e.pointerId !== pointerId || !wheel) {
                return;
            }
            e.preventDefault();
            pointerAxis.horizontal = deltaToAxis(e.clientX - wheel.x);
            pointerAxis.vertical = deltaToAxis(e.clientY - wheel.y);
        }

        function onPointerUp(e) {
            if (e.pointerId === pointerId) {
                clearPointer();
            }
        }

        document.addEventListener("keydown", e => onKey(e, true));
        document.addEventListener("keyup", e => onKey(e, false));
        canvas.addEventListener("pointerdown", onPointerDown);
        canvas.addEventListener("pointermove", onPointerMove);
        canvas.addEventListener("pointerup", onPointerUp);
        canvas.addEventListener("pointercancel", onPointerUp);
        canvas.addEventListener("lostpointercapture", onPointerUp);

        return {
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
            horizontalAxis: function () {
                return pointerId === null ? keyboardAxis.horizontal :
                    pointerAxis.horizontal;
            },
            verticalAxis: function () {
                return pointerId === null ? keyboardAxis.vertical :
                    pointerAxis.vertical;
            }
        };
    };
});
