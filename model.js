export function winningPlayers(game) {
  return game.teams ? game.teams[game.winnerTeam] : [game.winnerId];
}

export function pairStandings(games) {
  const pairs = new Map();
  for (const game of games) {
    if (!game.teams) continue;
    const ids = [...winningPlayers(game)].sort();
    const key = JSON.stringify(ids);
    const row = pairs.get(key) ?? { ids, wins: 0 };
    row.wins++;
    pairs.set(key, row);
  }
  return [...pairs.values()].sort((a, b) => b.wins - a.wins);
}

export function standings(players, games) {
  const rows = players.map(p => ({ ...p, wins: p.startingWins + games.filter(g => winningPlayers(g).includes(p.id)).length }));
  rows.sort((a,b) => b.wins-a.wins || a.name.localeCompare(b.name));
  let rank = 0;
  return rows.map((p,i) => { if (!i || p.wins !== rows[i-1].wins) rank=i+1; return {...p, rank}; });
}
export function orderedGames(games) {
  return [...games].sort((a,b) => b.playedAt-a.playedAt || b.createdAt-a.createdAt || b.id.localeCompare(a.id));
}
export function validatePlayer(name, photo, startingWins) {
  if (!name.trim() || name.trim().length > 40) throw new Error('Enter a name of 1 to 40 characters.');
  if (!Number.isInteger(startingWins) || startingWins < 0 || startingWins > 1000000) throw new Error('Previous wins must be a whole number from 0 to 1,000,000.');
  if (photo && new URL(photo).protocol !== 'https:') throw new Error('Photo URLs must use HTTPS.');
}
