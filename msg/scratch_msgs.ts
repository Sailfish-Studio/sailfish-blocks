/**
 * Scratch UI message catalogs.
 *
 * English is bundled eagerly because it is the default/fallback locale. All other
 * locales live in their own JSON module under ./locales/ and are loaded on
 * demand with `Blockly.ScratchMsgs.loadLocale(locale)`, so the editor's startup
 * chunk does not carry ~1 MB of translations the user is not using.
 *
 * The JSON files are generated from scratch-l10n (`msg/scratch_msgs.js`); the
 * English catalog is also the source of the blockly message defaults.
 */
import Blockly from '../core/blockly_namespace.ts';
import '../core/scratch_msgs.ts';
import en from './locales/en.json';

Blockly.ScratchMsgs.locales['en'] = en as Record<string, string>;

type LocaleModule = {default: Record<string, string>};

/** Locale code -> lazy loader for its message catalog. */
const localeLoaders: Record<string, () => Promise<LocaleModule>> = {
    'ab': () => import('./locales/ab.json'),
    'af': () => import('./locales/af.json'),
    'ar': () => import('./locales/ar.json'),
    'am': () => import('./locales/am.json'),
    'an': () => import('./locales/an.json'),
    'ast': () => import('./locales/ast.json'),
    'az': () => import('./locales/az.json'),
    'id': () => import('./locales/id.json'),
    'bn': () => import('./locales/bn.json'),
    'be': () => import('./locales/be.json'),
    'bg': () => import('./locales/bg.json'),
    'ca': () => import('./locales/ca.json'),
    'cs': () => import('./locales/cs.json'),
    'cy': () => import('./locales/cy.json'),
    'da': () => import('./locales/da.json'),
    'de': () => import('./locales/de.json'),
    'et': () => import('./locales/et.json'),
    'el': () => import('./locales/el.json'),
    'es': () => import('./locales/es.json'),
    'es-419': () => import('./locales/es-419.json'),
    'eo': () => import('./locales/eo.json'),
    'eu': () => import('./locales/eu.json'),
    'fa': () => import('./locales/fa.json'),
    'fil': () => import('./locales/fil.json'),
    'fr': () => import('./locales/fr.json'),
    'fy': () => import('./locales/fy.json'),
    'ga': () => import('./locales/ga.json'),
    'gd': () => import('./locales/gd.json'),
    'gl': () => import('./locales/gl.json'),
    'ko': () => import('./locales/ko.json'),
    'ha': () => import('./locales/ha.json'),
    'hy': () => import('./locales/hy.json'),
    'he': () => import('./locales/he.json'),
    'hi': () => import('./locales/hi.json'),
    'hr': () => import('./locales/hr.json'),
    'xh': () => import('./locales/xh.json'),
    'zu': () => import('./locales/zu.json'),
    'is': () => import('./locales/is.json'),
    'it': () => import('./locales/it.json'),
    'ka': () => import('./locales/ka.json'),
    'kk': () => import('./locales/kk.json'),
    'qu': () => import('./locales/qu.json'),
    'sw': () => import('./locales/sw.json'),
    'ht': () => import('./locales/ht.json'),
    'ku': () => import('./locales/ku.json'),
    'ckb': () => import('./locales/ckb.json'),
    'lv': () => import('./locales/lv.json'),
    'lt': () => import('./locales/lt.json'),
    'hu': () => import('./locales/hu.json'),
    'mi': () => import('./locales/mi.json'),
    'mn': () => import('./locales/mn.json'),
    'nl': () => import('./locales/nl.json'),
    'ja': () => import('./locales/ja.json'),
    'ja-Hira': () => import('./locales/ja-Hira.json'),
    'nb': () => import('./locales/nb.json'),
    'nn': () => import('./locales/nn.json'),
    'oc': () => import('./locales/oc.json'),
    'or': () => import('./locales/or.json'),
    'uz': () => import('./locales/uz.json'),
    'th': () => import('./locales/th.json'),
    'km': () => import('./locales/km.json'),
    'pl': () => import('./locales/pl.json'),
    'pt': () => import('./locales/pt.json'),
    'pt-br': () => import('./locales/pt-br.json'),
    'rap': () => import('./locales/rap.json'),
    'ro': () => import('./locales/ro.json'),
    'ru': () => import('./locales/ru.json'),
    'nso': () => import('./locales/nso.json'),
    'tn': () => import('./locales/tn.json'),
    'sk': () => import('./locales/sk.json'),
    'sl': () => import('./locales/sl.json'),
    'sr': () => import('./locales/sr.json'),
    'fi': () => import('./locales/fi.json'),
    'sv': () => import('./locales/sv.json'),
    'vi': () => import('./locales/vi.json'),
    'tr': () => import('./locales/tr.json'),
    'uk': () => import('./locales/uk.json'),
    'zh-cn': () => import('./locales/zh-cn.json'),
    'zh-tw': () => import('./locales/zh-tw.json'),
};

/**
 * Load the message catalog for `locale` if it is not in memory yet.
 * @param locale Locale code, e.g. 'de' or 'zh-cn'.
 * @returns Whether the locale is available (false for unknown locales).
 */
Blockly.ScratchMsgs.loadLocale = async function (locale: string): Promise<boolean> {
    if (Blockly.ScratchMsgs.locales[locale]) return true;
    const loader = localeLoaders[locale];
    if (!loader) return false;
    const module = await loader();
    Blockly.ScratchMsgs.locales[locale] = module.default;
    return true;
};
