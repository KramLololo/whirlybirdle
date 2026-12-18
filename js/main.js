require(["game", "util/config"], function (Game, config) {
    const players = [
        {id: "player-1", title: "Player 1"},
        {id: "player-2", title: "Player 2"},
    ];
    const playerHost = document.getElementById("players");
    const games = [];

    config.setPlayerCount(players.length);
    playerHost.style.setProperty("--player-count", players.length);
    for (const player of players) {
        const container = document.createElement("section");
        container.classList.add("player");
        container.setAttribute("aria-label", player.title);
        playerHost.appendChild(container);
        games.push(new Game(container, player.id));
    }

    config.throttleFPS(now => {
        const deltaFrames = config.elapsedFrames(now);
        for (const game of games) {
            game.update(deltaFrames);
            game.render();
        }
    }, 0);
});
