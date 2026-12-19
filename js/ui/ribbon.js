define(["ui/sprite", "util/config", "util/highscore"],
    (Sprite, config, highscore) => function createRibbon(camera) {
    // Ribbon renders while near highest altitude (best score).
    class Ribbon extends Sprite {
        constructor() {
            super("ribbon");

            this.updateDimensions();

            config.registerResizeEvent(() => this.updateDimensions());
            highscore.registerNewHighscoreCallback(() => this.updateAltitutde());
        }

        updateDimensions() {
            this.w = config.width;
            this.updateAltitutde(highscore.highscore);
        }

        updateAltitutde(highscore) {
            this.altitude = config.scoreToAltitude(highscore);
        }

        update() {
            if (!this.altitude) {
                return;
            }
            this.y = camera.focus({x: 0, y: -this.altitude}).y;
        }

        draw(ctx) {
            if (camera.canFitIn(this) && this.altitude) {
                super.draw(ctx);
                const padding = config.relativePixel(5);
                ctx.font = `${config.fontSize(14)}px Arial`;
                ctx.textBaseline = "bottom";
                ctx.textAlign = "left";
                ctx.fillStyle = "#555";
                ctx.fillText("Best: " + Math.floor(highscore.highscore),
                    padding, this.y - padding);
            }
        }
    }

    return new Ribbon();
});
