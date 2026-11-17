import { useEffect, useState } from 'react';
import '../../styles/Toast.css';

const VISIBLE_MS = 2500;

/** Shows the latest notice for a moment. A new notice id restarts the timer. */
const Toast = ({ notice }) => {
  const [hiddenId, setHiddenId] = useState(null);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setHiddenId(notice.id), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  if (!notice || hiddenId === notice.id) return null;

  return (
    <div className="toast" role="status" aria-live="polite" key={notice.id}>
      {notice.text}
    </div>
  );
};

export default Toast;
