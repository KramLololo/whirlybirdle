require(["game", "util/config"], function (Game, config) {
    const games = [];
    const playerHost = document.getElementById("players");

    for (let i = 0; i < config.gameAmount; i++) {
        const player = document.createElement("div");
        player.classList.add("player");
        playerHost.appendChild(player);
        games.push(new Game(player));
    }

    config.throttleFPS(now => {
        const deltaFrames = config.elapsedFrames(now);
        for (const game of games) {
            game.update(deltaFrames);
            game.render();
        }
    }, 0);
});
