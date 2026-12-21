require(["game", "util/config", "util/input"], (Game, config, Input) => {
    const games = [];
    const playerHost = document.getElementById("players");

    for (let i = 0; i < config.gameAmount; i++) {
        const player = document.createElement("div");
        player.classList.add("player");
        playerHost.appendChild(player);
        switch (i) {
            case 0:
                games.push(new Game(player, Input.inputTypes.WASD));
                break;
            case 1:
                games.push(new Game(player, Input.inputTypes.ARROWS));
                break;
            default:
                games.push(new Game(player, Input.inputTypes.POINTER));
        }
    }

    config.throttleFPS(now => {
        const deltaFrames = config.elapsedFrames(now);
        for (const game of games) {
            game.update(deltaFrames);
            game.render();
        }
    }, 0);
});
