define(function () {
    const settings = {
        // Browser framerate is unpredictable. All physics variables are based
        // on a machine of 60 FPS.
        fps: 60,
        // If set to true, scripts will account for missing or extra frames
        // based on the default FPS. This being said, the speed of the game will
        // be time-based, not frame-based.
        enableFramerateCalibration: true,
        // Static exported values.
        static: {
            gameAmount: 2,
            // How many frame does a power up last.
            powerUpDuration: 99,
            // The chance of the powerUp props appear on the platform.
            powerUpChance: 0.15,
            // Duration frames of one PowerUp joggle animation.
            powerUpJoggleDuration: 12,
            // Duration frames of one slime joggle animation.
            slimeJoggleDuration: 12,
            // How many frames should camera shake when android is hurt.
            cameraShakeDuration: 22,
        },
        // Resizable exported values.
        resizable: {
            // The preferred size of the canvas.
            width: {value: 600, int: true},
            height: {value: 1160, int: true},

            // Physics variables involving the android.
            gravity: {value: 0.52, int: false},
            moveVelocity: {value: 10, int: false},
            jumpVelocity: {value: -22, int: false},
            bounceVelocity: {value: -39, int: false},
            powerUpVelocity: {value: -39, int: false},
            maxFallingVelocity: {value: 14, int: false},

            // Horizontal padding to the canvas of the spawned platforms.
            platformPadding: {value: 15, int: true},
            // Vertical gap between every two platforms.
            platformGap: {value: 110, int: true},
            // Some platforms are constantly moving. This value specifies the speed
            // of them.
            platformMoveSpeed: {value: 1.5, int: false},
            // Range of PowerUp prop's vertical joggle.
            powerUpJoggleDistance: {value: 4, int: false},
            // Range of slime's joggle.
            slimeJoggleDistance: {value: 5, int: false},
            // Falling logic will be triggered if the android's position is
            // fallingThreshold lower than every platform.
            fallingThreshold: {value: 100, int: true},
            // How much should camera shake when android is hurt.
            cameraShakeDeltaX: {value: 2, int: false},
            cameraShakeDeltaY: {value: 4, int: false},
        },
        // Ratio as to the default values.
        ratio: 1,
        // Array of functions to call when there's been a resize event.
        resizeCallbacks: [],
    };

    const fps = {
        second: 1000,
        update: {
            interval: 200, // fps update interval
            last: 0,       // last fps update
            count: 0,      // frames since last fps update
            then: 0,       // last frame
        },
        throttle: {
            then: 0,
            fps: 0,
            animId: 0,
            callback: _ => _,
        },
    };

    const exports = {
        COLLIDE_TYPE_FALL: -2,
        COLLIDE_TYPE_HURT: -1,
        COLLIDE_TYPE_NONE: 0,
        COLLIDE_TYPE_JUMP: 1,
        COLLIDE_TYPE_BOUNCE: 2,
        COLLIDE_TYPE_POWER: 3,

        fps: 0,

        ...settings.static,
        ...settings.resizable
    };

    exports.fontSize = px => Math.ceil(px * settings.ratio);
    exports.relativePixel = px => px * settings.ratio;

    // Convert between android's altitude and score.
    exports.altitudeToScore = altitude => altitude / settings.ratio;
    exports.scoreToAltitude = score => score * settings.ratio;

    // Throttle rAF to a specific framerate.
    exports.throttleFPS = function(callback, throttle) {
        fps.throttle.callback = callback;
        fps.throttle.fps = throttle;

        function loop(now) {
            fps.throttle.animId = requestAnimationFrame(loop);

            if (!fps.throttle.fps) {
                fps.throttle.callback(now);
                return;
            }

            if (!fps.throttle.then) {
                fps.throttle.then = now;
                fps.throttle.callback(now);
                return;
            }

            const interval = fps.second / fps.throttle.fps;
            const elapsed = now - fps.throttle.then;
            if (elapsed > interval) {
                fps.throttle.then = now - elapsed % interval;
                fps.throttle.callback(now);
            }
        }

        fps.throttle.animId = requestAnimationFrame(loop);
        return {stop: () => cancelAnimationFrame(fps.throttle.animId)};
    };

    // Return elapsed frames since last call.
    exports.elapsedFrames = function(now) {
        if (!fps.update.then) {
            // function's first call, setup initial values.
            fps.update.then = now;
            fps.update.last = now;
            fps.update.count = 0;
            return 1;
        }

        let timeElapsed = now - fps.update.last;
        ++fps.update.count;
        if (timeElapsed >= fps.update.interval) {
            exports.fps = Math.round(fps.second / (timeElapsed / fps.update.count));
            fps.update.last = now;
            fps.update.count = 0;
        }

        timeElapsed = now - fps.update.then;
        fps.update.then = now;
        return settings.enableFramerateCalibration ?
            timeElapsed * settings.fps / fps.second : 1;
    };

    exports.hasEnabledFramerateCalibration = () =>
        settings.enableFramerateCalibration;

    exports.toggleFramerateCalibration = function() {
        if (!settings.enableFramerateCalibration) {
            fps.update.then = 0;
        }
        return settings.enableFramerateCalibration =
            !settings.enableFramerateCalibration;
    };

    exports.registerResizeEvent = callback => {
        settings.resizeCallbacks.push(callback);
    };

    settings.updateRatio = function(ratio) {
        this.ratio = ratio;
        for (const [key, value] of Object.entries(this.resizable)) {
            exports[key] = value.int ?
                Math.round(value.value * ratio) :
                value.value * ratio;
        }
    };

    function resize() {
        const playerWidth = window.innerWidth / settings.static.gameAmount;
        const availableHeight = window.innerHeight - 20;
        const ratio = Math.min(
            playerWidth / settings.resizable.width.value,
            availableHeight / settings.resizable.height.value
        );
        settings.updateRatio(ratio);

        for (const callback of settings.resizeCallbacks) {
            callback();
        }
    }

    window.addEventListener("resize", resize);
    resize();

    return exports;
});
