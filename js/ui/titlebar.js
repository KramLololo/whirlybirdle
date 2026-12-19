define(["util/config", "util/highscore"], (config, highscore) =>
function createTitleBar() {
    const fpsText = {
        x: 0, y: 0, w: 0, h: 0,
        clickBox: { x: 0, y: 0, w: 0, h: 0 }
    };
    fpsText.strikethrough = function(ctx) {
        ctx.strokeStyle = ctx.fillStyle;
        ctx.strokeRect(this.x, this.y + this.h / 2, this.w, 1);
    };
    fpsText.isClickingMe = function(point) {
        return this.clickBox.x < point.x &&
        this.clickBox.x + this.clickBox.w > point.x &&
        this.clickBox.y < point.y &&
        this.clickBox.y + this.clickBox.h > point.y;
    };
    fpsText.onClick = function(point) {
        if (!this.isClickingMe(point)) {
            return;
        }
        config.toggleFramerateCalibration();
    };

    const titleBar = {
        score: 0,
        draw(ctx) {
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
                `Score: ${Math.floor(this.score)}    Best: ${Math.floor(highscore.highscore)}`,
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
});
