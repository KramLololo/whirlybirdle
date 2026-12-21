define(["ui/android", "ui/spawns", "ui/ribbon", "ui/panel", "ui/titlebar",
    "util/config", "util/input", "util/camera", "util/highscore"],
    function(createAndroid, createSpawns, createRibbon, createPanel,
    createTitleBar, config, Input, createCamera, highscore
) {
    const pages = {
        HOME: "home",
        GAME: "game",
        GAME_OVER: "over",
    };

    class Workspace {
        constructor(container) {
            this.canvas = document.createElement("canvas");
            this.canvas.classList.add("game");
            this.canvas.width = config.width;
            this.canvas.height = config.height;
            this.context = this.canvas.getContext("2d");

            container.appendChild(this.canvas);
            this.sizeCanvas();
            this.enableRetinaDisplay();

            config.registerResizeEvent(() => {
                this.sizeCanvas();
                this.enableRetinaDisplay();
            });
        }

        sizeCanvas() {
            this.canvas.style.width = config.width + "px";
            this.canvas.style.height = config.height + "px";
            //this.canvas.width = config.width;
            //this.canvas.height = config.height;
        }

        enableRetinaDisplay() {
            this.canvas.width = config.width * devicePixelRatio;
            this.canvas.height = config.height * devicePixelRatio;
            this.context.scale(devicePixelRatio, devicePixelRatio);
            this.context.imageSmoothingEnabled = false;
        }
    }

    return class Game {
        constructor(container, inputType) {
            this.page = pages.HOME;
            this.frames = 0;
            this.gameOverAt = 0;

            this.workspace = new Workspace(container);
            this.input = new Input(this.workspace.canvas, inputType);
            this.camera = createCamera();
            this.android = createAndroid(this.input, this.camera);
            this.platforms = createSpawns(this.camera);
            this.ribbon = createRibbon(this.camera);
            this.panel = createPanel();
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
                    if (this.input.isSpaceTapped) {
                        this.restart();
                    }
                    break;
            }
        }

        updateGame(deltaFrames) {
            this.android.update(deltaFrames);
            this.platforms.update(deltaFrames, this.frames);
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
            }
            this.titleBar.draw(context);
        }

        showGameOver(delay = 0) {
            this.gameOverAt = this.frames + delay;
            highscore.offerNew(this.titleBar.score);
        }

        isPlaningGameOver() {
            return this.gameOverAt < Infinity;
        }

        isGameOver() {
            return this.frames >= this.gameOverAt;
        }
    };
});
