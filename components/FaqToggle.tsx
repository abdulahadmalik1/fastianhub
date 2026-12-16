import Icon from '@/components/Icon';
import styles from '@/components/GpaPage.module.css';

/** Phones: the question list starts folded behind one row; tapping it shows or hides them all. */
export default function FaqToggle() {
  return <>
    <input type="checkbox" id="questions-open" className={styles.faqToggle} />
    <label htmlFor="questions-open" className={styles.faqOpen}><span>See all questions</span><span>Hide questions</span><Icon name="chevron" size={16} /></label>
  </>;
}
