import { useI18n } from '../../i18n/context';
import { PRIVACY } from '../../i18n/privacy';
import styles from './OwnPrivacy.module.css';
import { RichText } from './RichText';

/**
 * The privacy page of a large site (`"privacy": "own"` in package.json), in the owner's words (src/i18n/privacy.ts). The table is a real table; on
 * a phone each row stands as a card, every cell under its heading, so nothing scrolls sideways.
 */
export default function OwnPrivacy() {
  const { t, language } = useI18n();
  const { summary, sections } = PRIVACY[language];
  return (
    <article className={styles.page}>
      <h1>{t.privacy}</h1>
      <p className={styles.summary}>
        <RichText text={summary} />
      </p>
      {sections.map(({ heading, text, table, list }) => (
        <section key={heading}>
          <h2>{heading}</h2>
          {text && (
            <p>
              <RichText text={text} />
            </p>
          )}
          {table && (
            <table>
              <thead>
                <tr>
                  {table.head.map((cell) => (
                    <th key={cell} scope="col">
                      {cell}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, i) => (
                      <td key={cell} data-label={table.head[i]}>
                        <RichText text={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {list && (
            <ul>
              {list.map((item) => (
                <li key={item}>
                  <RichText text={item} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </article>
  );
}
