import { useLayoutEffect } from 'react';
import lake from './engine';

// Gives the water the color of this screen. The moods are in water.js
export default function useMood(mood) {
    useLayoutEffect(() => lake.flood(mood), [mood]);
}
