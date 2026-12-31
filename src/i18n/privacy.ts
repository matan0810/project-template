import { SUPPORT } from '../contact';
import type { Language } from './strings';

/**
 * The privacy page. The words are the owner's: this is the wording approved for Pastpaper,
 * brought by the owner to what the template itself does (2026-12-31). `npm run no-groups` takes out the
 * parts about groups alone, and a few sentences that mention them stay for the owner to change. A project changes it with every change of what is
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
}

const CONTACT = `\`${SUPPORT}\``;

const he: PrivacyPage = {
  summary:
    'האתר חינמי ולא מסחרי. בשימוש ללא התחברות הנתונים נשמרים בדפדפן שלך בלבד. בעת התחברות עם Google, נשמור בשרת מזהה חד־כיווני (מגובב) ואת הנתונים שתיצור באתר — ללא שם חשבון Google, ללא כתובת מייל, ללא תמונה, ללא עוגיות, ללא פרסומות וללא כלי מעקב. השימוש באתר נמדד באמצעות מונים יומיים אנונימיים בלבד, ללא זיהוי משתמשים.',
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
            'שרתי Cloudflare (D1). שם התצוגה נשמר במכשירך בלבד. נמחק לפי בקשתך או אוטומטית לאחר 8 שנים ללא פעילות (אסימון התחברות פג לאחר שנה)',
          ],
          // groups:start
          [
            '**קבוצות**',
            'שם הקבוצה, כינוי, תפקיד ומועד הצטרפות, עם קישור לחשבון (מנהל קבוצה יכול להוסיף גם כינוי של מי שעוד לא התחבר) — לניהול הקבוצה. הכינויים גלויים לחברי הקבוצה ולמי שמחזיק בקישור ההזמנה',
            'שרתי Cloudflare (D1). נמחק במחיקת החשבון או הקבוצה; מי שיצא או הוסר מקבוצה — הכינוי נמחק לאחר שנה, או מיד לבקשתו. מנהל האתר יכול לחפש לפי שם קבוצה וכינוי מלאים כדי למחוק אדם לבקשתו',
          ],
          [
            '**יומן קבוצה**',
            'מה נעשה, מתי, על ידי מי וכלפי מי, לפי מזהים פנימיים — למעקב אחר פעולות בקבוצה',
            'שרתי Cloudflare (D1), לגישת מי שפתח את הקבוצה ומנהליה בלבד. נשמר עד שנה או עד 1,000 שורות',
          ],
          // groups:end
          [
            '**תקלות טכניות באתר**',
            'הודעת השגיאה, המסך שבו קרתה, גרסת האתר, סוג הדפדפן ומערכת ההפעלה (ללא פרטים מזהים או IP) — לאיתור תקלות ולתיקונן',
            'שרתי Cloudflare (D1), לטיפול מפעיל האתר בלבד. נמחק אוטומטית לאחר 90 יום',
          ],
          [
            '**דיווח על תקלה**',
            'טקסט חופשי (עד 300 תווים), המסך, גרסת האתר והיום (למחוברים בלבד, בלי קישור לחשבון) — לטיפול בדיווח. להגבלת הכמות נשמר מונה נפרד לפי מזהה מגובב',
            'שרתי Cloudflare (D1), לגישת מנהל האתר בלבד. נמחק כשטופל או לאחר 90 יום (אינו נמחק עם החשבון). המונה היומי נמחק בסוף היום',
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
            'שרתי Cloudflare. מזהי הגבלת קצב נספרים בזיכרון של Cloudflare לדקה בלבד ואינם נשמרים במסד הנתונים; יומן הבקשות נשמר עד 7 ימים לפי Cloudflare',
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
      text: 'המידע אינו נמכר ואינו משמש לפרסום, ואינו משותף עם אחרים מעבר למה שגלוי בתוך קבוצות כמפורט למעלה. לצורך התפעול הטכני האתר נעזר בספקים הבאים (ששרתיהם פועלים גם מחוץ לישראל): **GitHub Pages** או **Cloudflare** (אירוח קובצי האתר — מקבלים IP בטעינה), **Cloudflare** (שרת ומסד נתונים), ו־**Google** (התחברות ותיבת תמיכה, רק אם השתמשת בהן). מידע יימסר לצד שלישי רק אם נידרש לכך לפי דין או צו שיפוטי.',
    },
    {
      heading: '6. הזכויות שלך ומחיקה',
      text: 'בהתאם לחוק הגנת הפרטיות, התשמ"א–1981, תוכל לעיין, לתקן ולמחוק את המידע שלך:',
      list: [
        '**התנתקות:** בתפריט האישי, מתחת לעיגול עם האות הראשונה של השם. מסיימת את ההתחברות במכשיר הנוכחי בלבד; החשבון נשאר.',
        '**מחיקת החשבון:** בהגדרות. מוחקת מיד ובצורה בלתי הפיכה את החשבון, את כל ההתחברויות ואת הכינוי בקבוצות הנוכחיות. מי שפתח קבוצה שיש בה עוד אנשים מוחק אותה קודם. כינוי בקבוצה שיצאת ממנה קודם נמחק אחרי שנה מהיציאה (או מיד לבקשתך במייל), ודיווחים על תקלות אינם נמחקים עם החשבון כי אינם מקושרים אליו.',
        // groups:start
        '**הורדת נתוני קבוצה:** הקובץ נוצר במכשירך בלבד ומכיל את מה שגלוי לך בקבוצה.',
        // groups:end
        `לעיון, לתיקון או למחיקת פניות שנשלחו למייל או כינוי מקבוצה, פנה ל־${CONTACT}.`,
      ],
    },
    {
      heading: '7. אבטחת מידע, תחולה ועדכונים',
      text: 'אנו נוקטים אמצעי אבטחה מקובלים (HTTPS, מדיניות אבטחת תוכן, גיבוב מזהים ואסימונים עם מפתח סודי וצמצום מידע למינימום), אך אף מערכת מקוונת אינה חסינה לחלוטין. השירות ניתן בחינם וכפי שהוא (As-Is). האתר כפוף לדיני מדינת ישראל ועשוי לעדכן מדיניות זו מעת לעת.',
    },
  ],
};

const en: PrivacyPage = {
  summary:
    'The site is free and not commercial. Without signing in, data is kept in your browser only. When you sign in with Google, the server keeps a one-way (hashed) identifier and the data you create on the site: no Google account name, no email address, no picture, no cookies, no ads and no tracking tools. Use of the site is measured with anonymous daily counts only, and identifies nobody.',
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
            'Cloudflare servers (D1). The display name is kept on your device only. Deleted at your request, or automatically after 8 years without activity (a session expires after a year)',
          ],
          // groups:start
          [
            '**Groups**',
            'Group name, nickname, role and join date, linked to the account (a group manager can also add a nickname for someone who has not signed in yet), to run the group. Nicknames are visible to group members and to anyone holding the invite link',
            'Cloudflare servers (D1). Deleted when the account or group is deleted; if someone left or was removed from a group, their nickname is deleted after a year, or at once at their request. The site’s admin can search by full group name and nickname to delete a person at their request',
          ],
          [
            '**Group log**',
            'What was done, when, by whom and to whom, by internal identifiers, to keep track of actions in the group',
            'Cloudflare servers (D1), for the group’s creator and managers only. Kept for up to a year or up to 1,000 entries',
          ],
          // groups:end
          [
            '**Technical errors on the site**',
            'The error message, the screen it happened on, the site’s version, and the kind of browser and operating system (no identifying details, no IP), to find and fix faults',
            'Cloudflare servers (D1), for the operator only. Deleted automatically after 90 days',
          ],
          [
            '**Problem reports**',
            'Free text (up to 300 characters), the screen, the site’s version and the date (for signed-in users only, without a link to the account), to handle the report. To limit volume, a separate counter is kept by hashed identifier',
            'Cloudflare servers (D1), for the site’s admin only. Deleted when handled or after 90 days (not deleted with the account). The daily counter is deleted at the end of the day',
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
            'Cloudflare servers. Rate-limit identifiers are counted in Cloudflare’s memory for a minute only and are not stored in the database; the request log is kept for up to 7 days, by Cloudflare’s terms',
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
      text: 'Information is not sold, is not used for advertising, and is not shared with others beyond what is visible within groups as set out above. To run, the site relies on these providers, whose servers also operate outside Israel: **GitHub Pages** or **Cloudflare** (hosts the site’s files and receives your IP when they load), **Cloudflare** (server and database), and **Google** (sign-in and the support inbox, only if you use them). Information is given to a third party only if the law or a court order requires it.',
    },
    {
      heading: '6. Your rights, and deletion',
      text: 'Under the Israeli Protection of Privacy Law, 1981, you may see, correct and delete your information:',
      list: [
        '**Sign out:** in the personal menu, under the circle with the first letter of your name. Ends the session on this device only; the account stays.',
        '**Delete account:** in the settings. Deletes the account, all its sessions and your nickname in current groups from the server, at once and for good. Whoever opened a group with others in it deletes the group first. A nickname in a group you left earlier is deleted a year after leaving (or at once if you ask by email), and problem reports are not deleted with the account as they are not linked to it.',
        // groups:start
        '**Downloading group data:** the file is created on your device only and contains what is visible to you in the group.',
        // groups:end
        `To see or correct information, or to delete email you sent or a nickname from a group, write to ${CONTACT}.`,
      ],
    },
    {
      heading: '7. Security, governing law and updates',
      text: 'We use accepted security measures (HTTPS, a content security policy, identifiers and tokens hashed with a secret key, and as little information as possible), but no online system is completely immune. The service is free and provided as is. The site is subject to the laws of the State of Israel, and this policy may be updated from time to time.',
    },
  ],
};

export const PRIVACY: Record<Language, PrivacyPage> = { he, en };
