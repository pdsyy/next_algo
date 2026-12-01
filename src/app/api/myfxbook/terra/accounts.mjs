import { createMyfxbookService, MyfxbookError } from '../myfxbook.mjs';

export function createTerraService({ env = process.env, ...options } = {}) {
  const accounts = Object.freeze({
    legacy: 12232233,
    terra70k: 12207842,
    current: 12221229,
  });


  const urls = Object.freeze({
    legacy: "https://www.myfxbook.com/members/alg0_o/terra-mt4--archive-2/12232233",
    terra70k: "https://www.myfxbook.com/members/alg0_o/terra-70k--ar%D1%81hive-account/12207842",
    current: "https://www.myfxbook.com/members/alg0_o/terra-mt5--current-account/12221229",
  });
  const getAccount = createMyfxbookService({ ...options, env, accounts });
  return async function getTerraAccount(key) {
    if (!Object.hasOwn(accounts, key)) throw new MyfxbookError('INVALID_ACCOUNT');
    let accountUrl = null;
    const configuredUrl = String(urls[key] ?? '').trim();
    if (configuredUrl) {
      let parsed;
      try { parsed = new URL(configuredUrl); } catch { throw new MyfxbookError('NOT_CONFIGURED'); }
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port ||
          !['www.myfxbook.com', 'myfxbook.com'].includes(parsed.hostname)) {
        throw new MyfxbookError('NOT_CONFIGURED');
      }
      accountUrl = parsed.toString();
    }
    return { ...await getAccount(key), bot: 'terra', accountUrl };
  };
}

export const getTerraAccount = createTerraService();
