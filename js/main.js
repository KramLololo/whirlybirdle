require(["game", "util/config"], function (Game, config) {
    const players = ["Player 1", "Player 2"];
    const playerHost = document.getElementById("players");
    const games = [];

    config.setPlayerCount(players.length);
    playerHost.style.setProperty("--player-count", players.length);
    for (const title of players) {
        const container = document.createElement("section");
        container.classList.add("player");
        container.setAttribute("aria-label", title);
        playerHost.appendChild(container);
        games.push(new Game(container));
    }

    config.throttleFPS(now => {
        const deltaFrames = config.elapsedFrames(now);
        for (const game of games) {
            game.update(deltaFrames);
            game.render();
        }
    }, 0);
});
