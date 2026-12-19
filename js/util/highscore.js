define(() => {
    let highscore = Number(localStorage.getItem("best"));
    const newHighscoreCallbacks = [];

    return {
        get highscore() {
            return highscore;
        },

        offerNew(score) {
            if (score > highscore) {
                localStorage.setItem("best", score);
                highscore = score;

                for (const callback of newHighscoreCallbacks) {
                    callback();
                }
            }
        },

        registerNewHighscoreCallback(callback) {
            newHighscoreCallbacks.push(callback);
        }
    };
});
