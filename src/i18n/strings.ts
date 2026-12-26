export const LANGUAGES = ['he', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

/** Every piece of interface text, in Hebrew. English must provide the same keys. */
const he = {
  dir: 'rtl',
  brand: 'שם הפרויקט',
  switchLanguage: 'English',
  version: (v: string) => `גרסה ${v}`,
  heroTitle: 'שם הפרויקט',
  heroLine: 'משפט אחד שאומר מה זה.',
  settings: 'הגדרות',
  about: 'אודות',
  theme: 'מראה',
  themeDevice: 'לפי המכשיר',
  themeLight: 'בהיר',
  themeDark: 'כהה',
  errorTitle: 'משהו השתבש',
  errorText: 'המסך הזה נתקל בתקלה. אפשר לחזור לדף הראשי ולנסות שוב.',
  errorHome: 'לדף הראשי',
  // server:start
  account: 'חשבון',
  signIn: 'התחברות עם Google',
  signInNote: 'אפשר להשתמש באתר גם בלי להתחבר.',
  signingIn: 'מתחברים…',
  signInFailed: 'ההתחברות לא הושלמה',
  signInAgain: 'לנסות שוב',
  signedInAs: (name: string) => (name ? `התחברת בתור ${name}` : 'התחברת'),
  accountCode: 'קוד החשבון:',
  accountIdle: (years: number) => `חשבון שלא היה בשימוש ${years} שנים נמחק אוטומטית.`,
  signOut: 'התנתקות',
  deleteAccount: 'מחיקת החשבון',
  deleteAccountAsk: 'החשבון וכל מה שנשמר בו יימחקו מיד מהשרת ומכל המכשירים. אי אפשר לשחזר.',
  deleteAccountYes: 'כן, למחוק',
  cancel: 'ביטול',
  serverDown: 'לא הצלחנו להגיע לשרת, ושום דבר לא נמחק. אפשר לנסות שוב.',
  privacy: 'מדיניות פרטיות',
  report: 'דוח האתר',
  reportFailed: 'הדוח לא נטען. הוא פתוח למנהלי האתר בלבד.',
  reportUses: 'שימוש',
  reportDevices: 'מכשירים, פעם ביום',
  reportWeek: '7 ימים',
  reportMonth: '30 ימים',
  uses: { visit: 'כניסות', account: 'כניסות של מחוברים' },
  reportFailures: 'תקלות בשרת',
  reportNoFailures: 'אין תקלות בשרת.',
  reportFailure: (times: number, day: string) => `פעמים: ${times} · לאחרונה: ${day}`,
  reportErrors: 'תקלות',
  reportNoErrors: 'אין תקלות.',
  reportError: (devices: number, day: string, screen: string) =>
    `מכשירים: ${devices} · לאחרונה: ${day} · מסך: ${screen}`,
  reportDone: 'טופל',
  // server:end
};

export type Strings = typeof he;

const en: Strings = {
  dir: 'ltr',
  brand: 'Project name',
  switchLanguage: 'עברית',
  version: (v) => `Version ${v}`,
  heroTitle: 'Project name',
  heroLine: 'One sentence that says what this is.',
  settings: 'Settings',
  about: 'About',
  theme: 'Appearance',
  themeDevice: 'Same as device',
  themeLight: 'Light',
  themeDark: 'Dark',
  errorTitle: 'Something went wrong',
  errorText: 'This screen ran into a problem. Go back to the first screen and try again.',
  errorHome: 'To the first screen',
  // server:start
  account: 'Account',
  signIn: 'Sign in with Google',
  signInNote: 'The site works without signing in too.',
  signingIn: 'Signing in…',
  signInFailed: 'The sign-in did not finish',
  signInAgain: 'Try again',
  signedInAs: (name) => (name ? `Signed in as ${name}` : 'Signed in'),
  accountCode: 'Account code:',
  accountIdle: (years) => `An account not used for ${years} years is deleted automatically.`,
  signOut: 'Sign out',
  deleteAccount: 'Delete account',
  deleteAccountAsk:
    'The account and everything in it are deleted at once, from the server and every device. This cannot be undone.',
  deleteAccountYes: 'Yes, delete',
  cancel: 'Cancel',
  serverDown: 'The server could not be reached, and nothing was deleted. Try again.',
  privacy: 'Privacy policy',
  report: 'Site report',
  reportFailed: 'The report did not load. It is open to the site’s admins only.',
  reportUses: 'Use',
  reportDevices: 'Devices, once a day',
  reportWeek: '7 days',
  reportMonth: '30 days',
  uses: { visit: 'Visits', account: 'Visits signed in' },
  reportFailures: 'Server failures',
  reportNoFailures: 'No server failures.',
  reportFailure: (times, day) => `Times: ${times} · Last: ${day}`,
  reportErrors: 'Errors',
  reportNoErrors: 'No errors.',
  reportError: (devices, day, screen) => `Devices: ${devices} · Last: ${day} · Screen: ${screen}`,
  reportDone: 'Done',
  // server:end
};

export const STRINGS: Record<Language, Strings> = { he, en };

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some((language) => language === value);
}

/** Hebrew for Hebrew browsers or clocks set to Israel, English for everyone else. */
export function defaultLanguage(browserLanguages: readonly string[], timeZone = ''): Language {
  if (
    browserLanguages.some(
      (l) => l.toLowerCase().startsWith('he') || l.toLowerCase().startsWith('iw'),
    )
  )
    return 'he';
  return timeZone === 'Asia/Jerusalem' || timeZone === 'Asia/Tel_Aviv' ? 'he' : 'en';
}
