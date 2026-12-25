import { SUPPORT } from '../contact';
import type { Language } from './strings';

/**
 * The privacy page. The words are the owner's: this is the wording approved for Pastpaper,
 * cut to what the template itself does. A project changes it with every change of what is
 * stored, checks each fact against the code (SECURITY.md) and has the owner approve the words
 * before they ship. `**bold**` and `` `code` `` are the only marks.
 */
export interface PrivacyPage {
  summary: string;
  sections: {
    heading: string;
    text?: string;
    table?: { head: string[]; rows: string[][] };
    list?: string[];
  }[];
  updated: string;
}

const CONTACT = `\`${SUPPORT}\``;

const he: PrivacyPage = {
  summary:
    'האתר חינמי ולא מסחרי. בשימוש ללא התחברות הנתונים נשמרים בדפדפן שלך בלבד. בעת התחברות עם Google, נשמור בשרת רק מזהה חד־כיווני (מגובב) — ללא שם, ללא כתובת מייל, ללא תמונה, ללא עוגיות, ללא פרסומות וללא כלי מעקב. השימוש באתר נמדד באמצעות מונים יומיים אנונימיים בלבד, ללא זיהוי משתמשים.',
  sections: [
    {
      heading: '1. מפעיל האתר ויצירת קשר',
      text: `האתר מופעל כיוזמה פרטית וחינמית ללא כוונת רווח ("מפעיל האתר"). ליצירת קשר בנושאי פרטיות: ${CONTACT}`,
    },
    {
      heading: '2. מסירת מידע מרצון',
      text: 'אין חובה חוקית למסור לנו מידע, וניתן להשתמש באתר ללא התחברות.',
    },
    {
      heading: '3. איזה מידע נשמר ולכמה זמן',
      table: {
        head: ['סוג מידע', 'פירוט ומטרה', 'מיקום ותקופת שמירה'],
        rows: [
          [
            '**שימוש ללא התחברות**',
            'שפה ומראה — לתפקוד האתר',
            'בדפדפן שלך בלבד (`localStorage`), עד שתמחק',
          ],
          [
            '**חשבון מחובר (Google)**',
            'מזהה חשבון מגובב, אסימון התחברות מגובב ומועדי פעילות/תפוגה — לזיהוי החשבון',
            'שרתי Cloudflare (D1). שם התצוגה נשמר במכשירך בלבד. נמחק לפי בקשתך או אוטומטית לאחר 24 חודשים ללא פעילות (אסימון התחברות פג לאחר שנה)',
          ],
          [
            '**תקלות טכניות באתר**',
            'הודעת השגיאה, המסך שבו קרתה, גרסת האתר, סוג הדפדפן ומערכת ההפעלה (ללא פרטים מזהים או IP) — לאיתור תקלות ולתיקונן',
            'שרתי Cloudflare (D1), לטיפול מפעיל האתר בלבד. נמחק אוטומטית לאחר 90 יום',
          ],
          [
            '**ספירת שימוש**',
            'מונים יומיים אנונימיים של כניסות — לצורך תחזוקת האתר ושיפורו. ללא מזהים, ללא שמירת כתובת IP וללא שיוך לחשבון.',
            'נשמר ב־Cloudflare (D1) לגישת מנהלי האתר בלבד ונמחק אוטומטית לאחר כ־13 חודשים. למניעת ספירה כפולה נשמר חיווי יומי מקומי בדפדפן בלבד.',
          ],
          [
            '**פנייה במייל**',
            'כתובת המייל ותוכן הפנייה — למתן מענה',
            'תיבת הפניות הפרטית של המפעיל (Google Groups, גישה לבעלים בלבד), עד לסיום המעקב או לבקשת מחיקה',
          ],
          [
            '**אבטחה ומניעת הצפה**',
            'מזהים טכניים מגובבים (IP) למניעת עומס; יומן בקשות מינימלי (שיטה, נתיב וסטטוס ללא IP וללא תוכן)',
            'שרתי Cloudflare. מזהי הגבלת קצב נמחקים אוטומטית בתוך כשעה–שעתיים; יומן הבקשות נשמר עד 7 ימים לפי Cloudflare',
          ],
        ],
      },
    },
    {
      heading: '4. התחברות עם Google',
      text: 'האתר אינו טוען סקריפטים מ־Google ואינו פונה אליה אלא בלחיצה על "התחברות". אנו מבקשים הרשאת `openid profile` בלבד (ללא כתובת מייל). קישור תמונת הפרופיל אינו נשמר ואינו מעובד, השם מועבר לתצוגה במכשירך בלבד ואינו נשמר בשרת, ומזהה החשבון נשמר מגובב עם מפתח סודי בלבד. השימוש במידע מ־Google מוגבל אך ורק לזיהוי החשבון, בהתאם למדיניות Google API Services User Data Policy (כולל דרישות Limited Use).',
    },
    {
      heading: '5. ספקי תשתית והעברת מידע לחו"ל',
      text: 'המידע אינו נמכר ואינו משמש לפרסום, ונגיש למפעיל האתר בלבד. לצורך התפעול הטכני האתר נעזר בספקים הבאים (ששרתיהם פועלים גם מחוץ לישראל): **GitHub Pages** (אירוח קובצי האתר — מקבלת IP בטעינה), **Cloudflare** (שרת ומסד נתונים), ו־**Google** (התחברות ותיבת תמיכה, רק אם השתמשת בהן). מידע יימסר לצד שלישי רק אם נידרש לכך לפי דין או צו שיפוטי.',
    },
    {
      heading: '6. הזכויות שלך ומחיקה',
      text: 'בהתאם לחוק הגנת הפרטיות, התשמ"א–1981, תוכל לעיין, לתקן ולמחוק את המידע שלך:',
      list: [
        '**התנתקות:** בהגדרות. מסיימת את ההתחברות במכשיר הנוכחי בלבד; החשבון נשאר.',
        '**מחיקת החשבון:** בהגדרות. מוחקת מיד ובצורה בלתי הפיכה את החשבון וכל ההתחברויות מהשרת.',
        `לעיון, לתיקון או למחיקת פניות שנשלחו למייל, פנה ל־${CONTACT}.`,
      ],
    },
    {
      heading: '7. אבטחת מידע, תחולה ועדכונים',
      text: 'אנו נוקטים אמצעי אבטחה מקובלים (HTTPS, מדיניות אבטחת תוכן, גיבוב מזהים ואסימונים עם מפתח סודי וצמצום מידע למינימום), אך אף מערכת מקוונת אינה חסינה לחלוטין. השירות ניתן בחינם וכפי שהוא (As-Is). האתר כפוף לדיני מדינת ישראל ועשוי לעדכן מדיניות זו מעת לעת.',
    },
  ],
  updated: 'עודכן לאחרונה: 23 בדצמבר 2026',
};

const en: PrivacyPage = {
  summary:
    'The site is free and not commercial. Without signing in, data is kept in your browser only. When you sign in with Google, the server keeps only a one-way (hashed) identifier: no name, no email address, no picture, no cookies, no ads and no tracking tools. Use of the site is measured with anonymous daily counts only, and identifies nobody.',
  sections: [
    {
      heading: '1. Who runs the site, and contact',
      text: `The site is a private, free, non-profit initiative ("the operator"). For privacy matters: ${CONTACT}`,
    },
    {
      heading: '2. Giving information is your choice',
      text: 'You are under no legal duty to give us information, and the site can be used without signing in.',
    },
    {
      heading: '3. What is kept, and for how long',
      table: {
        head: ['Kind of information', 'Details and purpose', 'Where, and for how long'],
        rows: [
          [
            '**Use without signing in**',
            'Language and appearance, for the site to work',
            'In your browser only (`localStorage`), until you delete it',
          ],
          [
            '**Signed-in account (Google)**',
            'A hashed account identifier, a hashed session token, and times of activity and expiry, to recognise the account',
            'Cloudflare servers (D1). The display name is kept on your device only. Deleted at your request, or automatically after 24 months without activity (a session expires after a year)',
          ],
          [
            '**Technical errors on the site**',
            'The error message, the screen it happened on, the site’s version, and the kind of browser and operating system (no identifying details, no IP), to find and fix faults',
            'Cloudflare servers (D1), for the operator only. Deleted automatically after 90 days',
          ],
          [
            '**Counting use**',
            'Anonymous daily counts of visits, to maintain and improve the site. No identifiers, no stored IP address and no link to an account.',
            'Kept on Cloudflare (D1) for the site’s admins only, and deleted automatically after about 13 months. To avoid counting twice, a daily note is kept in your browser only.',
          ],
          [
            '**Contact by email**',
            'The email address and what was written, to answer',
            'The operator’s private support inbox (Google Groups, open to its owners only), until the matter is closed or you ask for deletion',
          ],
          [
            '**Security and flood protection**',
            'Hashed technical identifiers (IP) against overload; a minimal request log (method, path and status, without IP or content)',
            'Cloudflare servers. Rate-limit identifiers are deleted automatically within an hour or two; the request log is kept for up to 7 days, by Cloudflare’s terms',
          ],
        ],
      },
    },
    {
      heading: '4. Signing in with Google',
      text: 'The site loads no Google scripts and contacts Google only when you press "Sign in". We ask for the `openid profile` permission only (no email address). The link to your profile picture is neither kept nor processed, your name is passed to your device for display only and is not kept on the server, and the account identifier is kept only hashed with a secret key. Information from Google is used solely to recognise the account, in line with the Google API Services User Data Policy (including its Limited Use requirements).',
    },
    {
      heading: '5. Service providers and transfer abroad',
      text: 'Information is not sold, is not used for advertising, and is available to the operator only. To run, the site relies on these providers, whose servers also operate outside Israel: **GitHub Pages** (hosts the site’s files and receives your IP when they load), **Cloudflare** (server and database), and **Google** (sign-in and the support inbox, only if you use them). Information is given to a third party only if the law or a court order requires it.',
    },
    {
      heading: '6. Your rights, and deletion',
      text: 'Under the Israeli Protection of Privacy Law, 1981, you may see, correct and delete your information:',
      list: [
        '**Sign out:** in the settings. Ends the session on this device only; the account stays.',
        '**Delete account:** in the settings. Deletes the account and all its sessions from the server, at once and for good.',
        `To see or correct information, or to delete email you sent, write to ${CONTACT}.`,
      ],
    },
    {
      heading: '7. Security, governing law and updates',
      text: 'We use accepted security measures (HTTPS, a content security policy, identifiers and tokens hashed with a secret key, and as little information as possible), but no online system is completely immune. The service is free and provided as is. The site is subject to the laws of the State of Israel, and this policy may be updated from time to time.',
    },
  ],
  updated: 'Last updated: 23 December 2026',
};

export const PRIVACY: Record<Language, PrivacyPage> = { he, en };
