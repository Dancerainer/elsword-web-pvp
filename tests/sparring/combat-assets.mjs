import {resolve} from 'node:path';
import {loadServerCombatAssets} from '../../packages/combat-assets/server-assets.mjs';

// Share the asset catalogue in a single test process. Each scenario still
// creates its own native runtime, simulation and controllers.
const root=resolve(import.meta.dirname,'../..');
const assetRoot=resolve(process.env.WEB_PVP_ASSET_ROOT || process.env.RF_ASSET_ROOT || resolve(root,'artifacts'));
export const assets=await loadServerCombatAssets({root,assetRoot});
