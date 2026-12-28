import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {serverSetting} from '../../apps/server/environment.mjs';

// Use the same external runtime as the server. A caller-supplied root must
// be complete. Only an unconfigured source checkout can omit the models.
const supplied=process.env.WEBPVP_CHARACTER_ASSETS??serverSetting('ASSET_ROOT');
export const characterAssets=resolve(supplied??resolve(import.meta.dirname,'../../artifacts'));
export const skipModelTest=id=>supplied===undefined&&!existsSync(resolve(characterAssets,id,'fx/index.json'));
