// server:start
import type { AdminAct, Stop } from '../../shared/admin';
// server:end

export const LANGUAGES = ['he', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

/** Every piece of interface text, in Hebrew. English must provide the same keys. */
const he = {
  dir: 'rtl',
  brand: 'שם הפרויקט',
  language: 'שפה',
  languages: { he: 'עברית', en: 'English' },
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
  signInPaused: 'הכניסה לאתר עצורה כרגע. נסו שוב מאוחר יותר.',
  signInAgain: 'לנסות שוב',
  signedInAs: (name: string) => (name ? `התחברת בתור ${name}` : 'התחברת'),
  accountOf: (name: string) => (name ? `החשבון של ${name}` : 'החשבון שלי'),
  accountCode: 'קוד החשבון:',
  signOut: 'התנתקות',
  deleteAccount: 'מחיקת החשבון',
  /** What is typed before deleting. */
  deleteWord: 'מחיקה',
  deleting: {
    intro: 'המחיקה מיידית ואי אפשר לשחזר.',
    goes: {
      title: 'מה נמחק',
      list: [
        'החשבון, עם כל ההתחברויות שלו בכל המכשירים',
        // groups:start
        'הכינוי שלך בכל הקבוצות',
        'קבוצה שאין בה עוד מישהו עם חשבון',
        // groups:end
      ],
    },
    stays: {
      title: 'מה נשאר',
      list: [
        'דיווחים על תקלות ששלחתם: הם לא מקושרים לחשבון, ונמחקים בתוך 90 יום',
        // groups:start
        'כינוי בקבוצה שיצאת ממנה בעבר: הוא נמחק מעצמו אחרי שנה מהיציאה',
        // groups:end
        'השפה והמראה שנבחרו במכשיר הזה',
      ],
    },
    typeWord: (word: string) => `כדי למחוק, כתבו: ${word}`,
    failed: 'המחיקה לא הצליחה, ושום דבר לא נמחק. אפשר לנסות שוב.',
    ownerStays:
      'פתחת קבוצה שיש בה עוד משתתפים, ולכן שום דבר לא נמחק. קודם מוחקים את הקבוצה בעמוד שלה, ואז את החשבון.',
    signedOut: 'ההתחברות כבר הסתיימה, ושום דבר לא נמחק. כדי למחוק, התחברו שוב.',
    done: 'החשבון נמחק',
    doneText: 'יצאת מהחשבון בכל המכשירים.',
  },
  cancel: 'ביטול',
  close: 'סגירה',
  privacy: 'מדיניות פרטיות',
  privacyPage: 'לקריאה בעמוד נפרד',
  siteMessage: 'הודעה לכולם',
  report: {
    title: 'דיווח על תקלה',
    what: 'מה השתבש?',
    note: 'נא לא לכתוב פרטים אישיים. הדיווח נשלח בלי קישור לחשבון שלכם, ולכן לא נוכל לחזור אליכם.',
    signIn: 'כדי לשלוח דיווח צריך להתחבר. מה שכתבתם יישאר כאן.',
    send: 'שליחת הדיווח',
    sent: 'הדיווח נשלח. תודה!',
    failed: 'הדיווח לא נשלח. אפשר לנסות שוב.',
    many: (n: number) => `אפשר לשלוח עד ${n} דיווחים ביום. נסו שוב מחר.`,
    list: 'דיווחים על תקלות',
    none: 'אין דיווחים שמחכים.',
    handledText: 'הדיווח יימחק. אי אפשר לשחזר אותו.',
    handledYes: 'מחיקת הדיווח',
  },
  // groups:start
  /** The rest of the groups' words come with their screens (src/i18n/groups.ts). */
  groups: 'קבוצות',
  joinGroup: 'הצטרפות לקבוצה',
  // groups:end
  uses: { visit: 'ביקורים', account: 'מהם של מחוברים' },
  admin: {
    title: 'מסך אדמין',
    failed: 'העמוד לא נטען. הוא פתוח רק לאדמין.',
    notDone: 'הפעולה לא בוצעה. אפשר לנסות שוב.',
    numbers: 'האתר במספרים',
    accounts: 'חשבונות',
    sums: (week: number, month: number) => `${week} בשבוע, ${month} בחודש`,
    usesHint: 'כל מכשיר נספר פעם אחת ביום. הביקורים שלך לא נספרים.',
    messageHint: 'שורה אחת בראש האתר, לכל מי שנכנס. היא יורדת מעצמה.',
    inHebrew: 'בעברית',
    inEnglish: 'באנגלית (לא חובה)',
    stays: 'תישאר',
    days: (n: number) => (n === 1 ? 'יום' : `${n} ימים`),
    putUp: 'פרסום ההודעה',
    takeDown: 'הורדת ההודעה',
    until: (when: string) => `יורדת מעצמה: ${when}`,
    health: 'תקינות',
    siteVersion: 'גרסת האתר',
    serverVersion: 'גרסת השרת',
    unknown: 'לא ידוע',
    database: 'מסד הנתונים',
    used: (mb: string, share: string) => `${mb} מגה, ${share} מהמקום החינמי`,
    failures: 'תקלות בשרת',
    errors: 'תקלות במכשירים',
    none: (days: number) => `לא היו ב-${days} הימים האחרונים`,
    met: (times: number, when: string) => `פעמים: ${times} · לאחרונה: ${when}`,
    metOn: (devices: number, when: string) => `מכשירים: ${devices} · לאחרונה: ${when}`,
    fell: 'המסך קרס',
    settled: 'טופל',
    log: 'יומן הפעולות',
    logShow: 'הצגת היומן',
    logEmpty: 'עוד לא נעשתה כאן פעולה.',
    acts: {
      message: 'פורסמה הודעה לכולם',
      'message-down': 'ההודעה לכולם הורדה',
      stop: 'הכניסה לאתר נעצרה',
      resume: 'הכניסה לאתר חזרה לפעול',
      'error-done': 'תקלה במכשיר סומנה כטופלה',
      'report-done': 'דיווח על תקלה סומן כטופל',
      // groups:start
      'stop-groups': 'פתיחת קבוצות נעצרה',
      'resume-groups': 'פתיחת קבוצות חזרה לפעול',
      person: 'מחיקה של אדם אחד מקבוצה',
      // groups:end
    } satisfies Record<AdminAct, string>,
    danger: 'פעולות מסוכנות',
    stops: {
      'sign-in': {
        stop: 'עצירת הכניסה לאתר',
        text: 'אף אחד חוץ מהאדמין לא יוכל להיכנס לחשבון. מי שכבר מחובר ממשיך כרגיל, וכל האתר נשאר פתוח לצפייה.',
        stopped: 'הכניסה לאתר עצורה. רק האדמין יכול להיכנס.',
        resume: 'להחזיר את הכניסה',
      },
      // groups:start
      groups: {
        stop: 'עצירת פתיחת קבוצות',
        text: 'אי אפשר יהיה לפתוח קבוצות חדשות. הקבוצות שכבר קיימות ממשיכות כרגיל, וגם ההצטרפות אליהן.',
        stopped: 'פתיחת קבוצות עצורה. הקבוצות הקיימות פועלות כרגיל.',
        resume: 'להחזיר את פתיחת הקבוצות',
      },
      // groups:end
    } satisfies Record<Stop, Record<'stop' | 'text' | 'stopped' | 'resume', string>>,
  },
  // server:end
};

export type Strings = typeof he;

const en: Strings = {
  dir: 'ltr',
  brand: 'Project name',
  language: 'Language',
  languages: { he: 'עברית', en: 'English' },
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
  signInPaused: 'Signing in is stopped for now. Try again later.',
  signInAgain: 'Try again',
  signedInAs: (name) => (name ? `Signed in as ${name}` : 'Signed in'),
  accountOf: (name) => (name ? `${name}'s account` : 'My account'),
  accountCode: 'Account code:',
  signOut: 'Sign out',
  deleteAccount: 'Delete account',
  deleteWord: 'delete',
  deleting: {
    intro: 'It is deleted at once, and cannot be brought back.',
    goes: {
      title: 'What is deleted',
      list: [
        'The account, and every sign-in of it on every device',
        // groups:start
        'Your nickname in every group',
        'A group with nobody else in it who has an account',
        // groups:end
      ],
    },
    stays: {
      title: 'What stays',
      list: [
        'Problems you reported: they are not linked to the account, and are deleted within 90 days',
        // groups:start
        'A nickname in a group you left before: it is deleted by itself a year after you left',
        // groups:end
        'The language and appearance chosen on this device',
      ],
    },
    typeWord: (word) => `To delete, type: ${word}`,
    failed: 'That did not work, and nothing was deleted. Try again.',
    ownerStays:
      'You opened a group that others are in, so nothing was deleted. Delete the group on its page first, and then the account.',
    signedOut: 'The sign-in had already ended, and nothing was deleted. Sign in again to delete.',
    done: 'The account was deleted',
    doneText: 'You are signed out on every device.',
  },
  cancel: 'Cancel',
  close: 'Close',
  privacy: 'Privacy policy',
  privacyPage: 'Read it on its own page',
  siteMessage: 'A message to everyone',
  report: {
    title: 'Report a problem',
    what: 'What went wrong?',
    note: "Please don't include personal details. Reports are not linked to your account, so we can't reply.",
    signIn: 'Sign in to send a report. What you wrote stays here.',
    send: 'Send the report',
    sent: 'Report sent. Thank you!',
    failed: 'The report was not sent. Try again.',
    many: (n) => `Up to ${n} reports a day. Try again tomorrow.`,
    list: 'Problem reports',
    none: 'No reports are waiting.',
    handledText: 'The report will be deleted. It cannot be brought back.',
    handledYes: 'Delete the report',
  },
  // groups:start
  groups: 'Groups',
  joinGroup: 'Join a group',
  // groups:end
  uses: { visit: 'Visits', account: 'Of them signed in' },
  admin: {
    title: 'Admin',
    failed: 'The page did not load. It is open to the admin only.',
    notDone: 'That was not done. Try again.',
    numbers: 'The site in numbers',
    accounts: 'Accounts',
    sums: (week, month) => `${week} in a week, ${month} in a month`,
    usesHint: 'Each device is counted once a day. Your own visits are not counted.',
    messageHint: 'One line at the top of the site, for whoever comes in. It goes by itself.',
    inHebrew: 'In Hebrew',
    inEnglish: 'In English (optional)',
    stays: 'Stays for',
    days: (n) => (n === 1 ? 'a day' : `${n} days`),
    putUp: 'Publish the message',
    takeDown: 'Take the message down',
    until: (when) => `Goes by itself: ${when}`,
    health: 'Health',
    siteVersion: 'The site’s version',
    serverVersion: 'The server’s version',
    unknown: 'Unknown',
    database: 'The database',
    used: (mb, share) => `${mb} MB, ${share} of the free space`,
    failures: 'Failures of the server',
    errors: 'Errors on devices',
    none: (days) => `None in the last ${days} days`,
    met: (times, when) => `Times: ${times} · Last: ${when}`,
    metOn: (devices, when) => `Devices: ${devices} · Last: ${when}`,
    fell: 'the screen fell',
    settled: 'Dealt with',
    log: 'The log',
    logShow: 'Show the log',
    logEmpty: 'Nothing was done here yet.',
    acts: {
      message: 'A message to everyone was published',
      'message-down': 'The message to everyone was taken down',
      stop: 'Signing in was stopped',
      resume: 'Signing in was allowed again',
      'error-done': 'An error on devices was dealt with',
      'report-done': 'A problem report was dealt with',
      // groups:start
      'stop-groups': 'Opening groups was stopped',
      'resume-groups': 'Opening groups was allowed again',
      person: 'One person was deleted from a group',
      // groups:end
    },
    danger: 'Dangerous actions',
    stops: {
      'sign-in': {
        stop: 'Stop signing in',
        text: 'Nobody but the admin will be able to sign in. Whoever is signed in goes on as usual, and the whole site stays open to look at.',
        stopped: 'Signing in is stopped. Only the admin can sign in.',
        resume: 'Allow signing in again',
      },
      // groups:start
      groups: {
        stop: 'Stop new groups',
        text: 'Nobody will be able to open a new group. The groups there are go on as usual, and so does joining them.',
        stopped: 'Opening groups is stopped. The groups there are go on as usual.',
        resume: 'Allow new groups again',
      },
      // groups:end
    },
  },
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
