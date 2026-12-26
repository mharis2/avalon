import React, { useLayoutEffect, useRef } from 'react';
import Icon from '../components/Icon';
import { useGame } from '../context/GameContext';
import lake from './engine';

// One for each seat, so a player has the same color on every phone
const COLORS = ['#ff6b57', '#ffc63d', '#8a63ff', '#ff86bd', '#4cc96a', '#2f62e8', '#ff9a3d', '#f3fbff', '#b8409a', '#0d5f74'];
const LIGHT = ['#ff6b57', '#ffc63d', '#ff86bd', '#4cc96a', '#ff9a3d', '#f3fbff']; // these need dark letters

const NOBODY = [];

/*
 * All players as drops in a ring, with you at the bottom and the turn order running clockwise.
 * It fills the free space of the screen. The engine moves the drops, so they glide on when the screen changes.
 *
 * team: IDs of the players that have run together in the middle. Whoever has left the game is skipped
 * open: leave room in the middle for a team that is still empty
 * tall: names take two lines
 * crown: ID of the player who wears it. That is the leader, unless a screen says otherwise. null for nobody
 * onPick(id): makes the drops tappable. canPick(player) can leave some out
 * show(player, index): changes how one looks: { color, inside, note, about, className, scale, large }.
 *   about is a word that only screen readers get. large fills the middle of the ring
 * onArrange(places): called with the places in pixels, see arrange() in engine.js
 * children: what stands in the middle of the ring
 * center: { width, height } of the children at their largest. On a small screen less height is left for them, --tall
 */
export default function Players({ team = NOBODY, open = false, tall = false, crown, onPick, canPick, show, onArrange, center, children }) {
    const { players, playerId, currentLeader } = useGame();
    const wearer = crown === undefined ? currentLeader?.id : crown;
    const members = team.filter((id) => players.some((p) => p.id === id));
    const pool = useRef(null);
    const drops = useRef(null);

    const mine = Math.max(0, players.findIndex((p) => p.id === playerId));
    const looks = players.map((player, i) => ({ color: COLORS[i], ...show?.(player, i) }));

    useLayoutEffect(() => {
        lake.seat(pool.current, {
            label: tall ? 38 : 22,
            open,
            center,
            onArrange,
            players: players.map((player, i) => ({
                id: player.id,
                element: drops.current.children[i],
                slot: (i - mine + players.length) % players.length,
                order: members.indexOf(player.id),
                color: looks[i].color,
                scale: looks[i].scale,
                large: looks[i].large,
            })),
        });
    });
    useLayoutEffect(() => {
        const box = pool.current;
        return () => lake.unseat(box);
    }, []);

    return (
        <div className="pool" ref={pool}>
            {children && <div className="middle">{children}</div>}
            <div className="drops" ref={drops}>
                {players.map((player, i) => {
                    const { color, inside, note, about, className = '' } = looks[i];
                    const name = player.id === playerId ? 'You' : player.name;
                    const away = player.connected === false;
                    const leads = player.id === wearer;
                    const inTeam = members.includes(player.id);
                    const label = [name, note, about, leads && 'leader', away && (player.gone ? 'left' : 'offline')].filter(Boolean).join(', ');
                    return (
                        <div key={player.id}>
                            <button
                                type="button"
                                className={`drop ${inTeam ? 'in' : ''} ${away ? 'away' : ''} ${LIGHT.includes(color) ? 'light' : ''} ${className}`}
                                style={{ '--color': color }}
                                disabled={!onPick || canPick?.(player) === false}
                                aria-pressed={onPick ? inTeam : undefined}
                                aria-label={label}
                                onClick={() => onPick(player.id)}
                            >
                                <span className="skin">
                                    {inside || (away ? <Icon name="offline" /> : <b>{[...player.name][0].toUpperCase()}</b>)}
                                </span>
                                <span className="name">
                                    {name}
                                    {note && <small>{note}</small>}
                                </span>
                                {leads && <Icon name="crown" className="crown" />}
                            </button>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
