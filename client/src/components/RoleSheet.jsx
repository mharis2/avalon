import React from 'react';
import { useGame } from '../context/GameContext';
import { ROLES, titled } from '../game/rules';
import Card from '../lake/Card';
import RoleText from './RoleText';
import Sheet from './Sheet';

export default function RoleSheet({ onClose }) {
    const { roleInfo } = useGame();
    return (
        <Sheet label="Your role" onClose={onClose} closeText="Hide my role">
            <div className="sheet-card"><Card kind={roleInfo.roleKey} label={ROLES[roleInfo.roleKey].name} /></div>
            <h2>You are {titled(roleInfo.roleKey)}</h2>
            <RoleText />
        </Sheet>
    );
}
