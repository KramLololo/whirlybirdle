define(["ui/android", "ui/spawns", "ui/ribbon", "ui/panel", "util/config",
    "util/input", "util/camera"], function (createAndroid, createSpawns,
    createRibbon, createPanel, config, createInput, createCamera
) {
    const pages = {
        HOME: "home",
        GAME: "game",
        GAME_OVER: "over",
    };

    function loadBestScore() {
        const scores = [Number(localStorage.getItem("best")) || 0];
        const legacyKeys = [];

        for (let i = 0; i < localStorage.length; ++i) {
            const key = localStorage.key(i);
            if (key && key.indexOf("best-") === 0) {
                legacyKeys.push(key);
                scores.push(Number(localStorage.getItem(key)) || 0);
            }
        }

        const value = Math.max.apply(Math, scores);
        if (legacyKeys.length) {
            localStorage.setItem("best", value);
            legacyKeys.forEach(key => localStorage.removeItem(key));
        }
        return value;
    }

    const bestScore = {value: loadBestScore()};

    function createTitleBar() {
        const fpsText = {
            x: 0, y: 0, w: 0, h: 0,
            clickBox: {x: 0, y: 0, w: 0, h: 0},
            clickInterval: 600,
            clickStreak: 6,
            clickCount: 0,
            lastClickTime: 0,
        };
        fpsText.isClickingMe = function (point) {
            return point.x > this.clickBox.x &&
                point.x < this.clickBox.x + this.clickBox.w &&
                point.y > this.clickBox.y &&
                point.y < this.clickBox.y + this.clickBox.h;
        };
        fpsText.strikethrough = function (ctx) {
            ctx.strokeStyle = ctx.fillStyle;
            ctx.strokeRect(this.x, this.y + this.h / 2, this.w, 1);
        };
        fpsText.onClick = function (point) {
            if (!this.isClickingMe(point)) {
                return;
            }
            const now = performance.now();
            if (!this.lastClickTime) {
                this.lastClickTime = now;
                this.clickCount = 1;
                return;
            }
            if (now - this.lastClickTime < this.clickInterval) {
                if (++this.clickCount >= this.clickStreak) {
                    this.clickCount = 0;
                    const flag = config.toggleFramerateCalibration();
                    alert((flag ? "Enabled" : "Disabled") +
                        " framerate calibration.");
                }
            } else {
                this.clickCount = 1;
            }
            this.lastClickTime = now;
        };

        const titleBar = {
            score: 0,
            get bestScore() {
                return bestScore.value;
            },
            updateBestScore: function () {
                if (this.score > bestScore.value) {
                    bestScore.value = this.score;
                    localStorage.setItem("best", bestScore.value);
                }
            },
            draw: function (ctx) {
                const paddingTop = config.relativePixel(60);
                const paddingLeft = config.relativePixel(40);
                const fontSize = config.fontSize(20);

                ctx.fillStyle = "#555";
                ctx.font = `${fontSize}px Arial`;
                ctx.textBaseline = "bottom";
                ctx.textAlign = "left";
                ctx.clearRect(0, 0, config.width,
                    paddingTop + config.relativePixel(5));
                ctx.fillText(
                    `Score: ${Math.floor(this.score)}    Best: ${Math.floor(this.bestScore)}`,
                    paddingLeft, paddingTop
                );
                ctx.textAlign = "right";
                ctx.fillText(`FPS: ${config.fps}`,
                    config.width - paddingLeft, paddingTop);
                if (!fpsText.w) {
                    fpsText.w = ctx.measureText("FPS: 00").width;
                    fpsText.x = config.width - paddingLeft - fpsText.w;
                    fpsText.h = config.relativePixel(24);
                    fpsText.y = paddingTop - fpsText.h;
                    const pad = fpsText.h;
                    fpsText.clickBox = {
                        x: fpsText.x - pad,
                        y: fpsText.y - pad,
                        w: fpsText.w + pad * 2,
                        h: fpsText.h + pad * 2,
                    };
                }
                if (!config.hasEnabledFramerateCalibration()) {
                    fpsText.strikethrough(ctx);
                }
            },
            onClick(point) {
                fpsText.onClick(point);
            },
        };

        config.registerResizeEvent(() => fpsText.w = 0);
        return titleBar;
    }

    function createWorkspace(container) {
        const workspace = {canvas: null, context: null};

        function sizeCanvas() {
            workspace.canvas.style.width = config.width + "px";
            workspace.canvas.style.height = config.height + "px";
        }

        function enableRetinaDisplay() {
            workspace.canvas.width = config.width * devicePixelRatio;
            workspace.canvas.height = config.height * devicePixelRatio;
            workspace.context.scale(devicePixelRatio, devicePixelRatio);
            workspace.context.imageSmoothingEnabled = false;
        }

        workspace.canvas = document.createElement("canvas");
        workspace.canvas.width = config.width;
        workspace.canvas.height = config.height;
        workspace.canvas.classList.add("game");
        workspace.context = workspace.canvas.getContext("2d");
        container.appendChild(workspace.canvas);
        sizeCanvas();
        enableRetinaDisplay();

        config.registerResizeEvent(function () {
            sizeCanvas();
            enableRetinaDisplay();
        });

        return workspace;
    }

    return class Game {
        constructor(container) {
            this.page = pages.HOME;
            this.frames = 0;
            this.gameOverAt = 0;

            this.workspace = createWorkspace(container);
            this.input = createInput(this.workspace.canvas);
            this.camera = createCamera(config);
            this.android = createAndroid(config, this.camera, this.input);
            this.platforms = createSpawns(config, this.camera);
            this.ribbon = createRibbon(this.camera, config);
            this.panel = createPanel(config);
            this.titleBar = createTitleBar();

            this.workspace.canvas.addEventListener(
                "pointerdown", this.onPointerDown.bind(this)
            );
        }

        onPointerDown(e) {
            const rect = this.workspace.canvas.getBoundingClientRect();
            const point = {
                x: (e.clientX - rect.left) * config.width / rect.width,
                y: (e.clientY - rect.top) * config.height / rect.height,
            };
            if (this.page !== pages.GAME && this.panel.isClickingRestart(point)) {
                this.restart();
            }
            this.titleBar.onClick(point);
        }

        restart() {
            this.page = pages.GAME;
            this.frames = 0;
            this.gameOverAt = Infinity;
            this.titleBar.score = 0;
            this.android.reset();
            this.platforms.reset();
            this.ribbon.setBestScore(this.titleBar.bestScore);
        }

        update(deltaFrames) {
            if (deltaFrames > 20) {
                deltaFrames = 1;
            }
            this.frames += deltaFrames;

            switch (this.page) {
                case pages.GAME:
                    if (this.isGameOver()) {
                        this.page = pages.GAME_OVER;
                    } else {
                        this.updateGame(deltaFrames);
                    }
                    break;
                case pages.HOME:
                case pages.GAME_OVER:
                    this.panel.update(deltaFrames);
                    if (this.input.isSpaceTapped()) {
                        this.restart();
                    }
                    break;
                default:
                    break;
            }
        }

        updateGame(deltaFrames) {
            this.android.update(deltaFrames);
            this.platforms.update(deltaFrames, this.frames);
            if (this.ribbon.bestScore !== this.titleBar.bestScore) {
                this.ribbon.setBestScore(this.titleBar.bestScore);
            }
            this.ribbon.update();
            this.titleBar.score = config.altitudeToScore(this.android.maxAltitude);

            if (this.isPlaningGameOver()) {
                return;
            }
            const nextAndroid = this.android.predict(deltaFrames);
            const collideType = this.platforms.checkCollision(nextAndroid);
            switch (collideType) {
                case config.COLLIDE_TYPE_JUMP:
                    this.android.jump();
                    break;
                case config.COLLIDE_TYPE_BOUNCE:
                    this.android.bounce();
                    break;
                case config.COLLIDE_TYPE_POWER:
                    this.android.powerUp();
                    break;
                case config.COLLIDE_TYPE_HURT:
                    this.android.hurt();
                    this.showGameOver(50);
                    break;
                case config.COLLIDE_TYPE_FALL:
                    this.android.fall();
                    this.showGameOver(50);
                    break;
                default:
                    break;
            }
        }

        render() {
            const {context} = this.workspace;
            context.clearRect(0, 0, config.width, config.height);

            switch (this.page) {
                case pages.HOME:
                    this.panel.draw(context, "START GAME");
                    break;
                case pages.GAME:
                    this.android.draw(context);
                    this.platforms.draw(context);
                    this.ribbon.draw(context);
                    break;
                case pages.GAME_OVER:
                    this.panel.draw(context, "GAME OVER");
                    break;
                default:
                    break;
            }
            this.titleBar.draw(context);
        }

        showGameOver(delay = 0) {
            this.gameOverAt = this.frames + delay;
            this.titleBar.updateBestScore();
        }

        isPlaningGameOver() {
            return this.gameOverAt < Infinity;
        }

        isGameOver() {
            return this.frames >= this.gameOverAt;
        }
    };
});
